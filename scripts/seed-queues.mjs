#!/usr/bin/env node
/**
 * Seeds sample SQS queues on the running Floci so the populated /sqs
 * page has variety to render: standard + FIFO, a DLQ pair, an
 * empty queue, and one with a chunky depth. Sends a handful of messages
 * into the busy ones so the depth ticker has something to flash on.
 *
 *   npm run seed:queues
 *   FLOCI_ENDPOINT=… node scripts/seed-queues.mjs
 *
 * Idempotent — already-existing queues are reused.
 */

import {
  CreateQueueCommand,
  GetQueueAttributesCommand,
  GetQueueUrlCommand,
  ListQueuesCommand,
  SendMessageBatchCommand,
  SetQueueAttributesCommand,
  SQSClient,
} from "@aws-sdk/client-sqs";
import { randomUUID } from "node:crypto";
import process from "node:process";

const ENDPOINT = process.env.FLOCI_ENDPOINT ?? "http://localhost:4566";

const sqs = new SQSClient({
  endpoint: ENDPOINT,
  region: "us-east-1",
  credentials: { accessKeyId: "test", secretAccessKey: "test" },
});

const QUEUES = [
  { name: "order-events-dlq", fifo: false },
  {
    name: "order-events.fifo",
    fifo: true,
    redriveDlq: "order-events-dlq",
    initialMessages: 14,
    fifoGroup: "orders",
  },
  { name: "email-outbound-dlq", fifo: false },
  {
    name: "email-outbound",
    fifo: false,
    redriveDlq: "email-outbound-dlq",
    initialMessages: 8,
  },
  { name: "webhook-retries.fifo", fifo: true, initialMessages: 3, fifoGroup: "webhook" },
  { name: "image-transcode", fifo: false },
  { name: "analytics-stream-ingest", fifo: false, initialMessages: 60 },
];

const C = { ok: "\x1b[32m", skip: "\x1b[2m", err: "\x1b[31m", reset: "\x1b[0m" };

async function ensureQueue(spec) {
  try {
    const res = await sqs.send(new GetQueueUrlCommand({ QueueName: spec.name }));
    console.log(`${C.skip}- ${spec.name} (exists)${C.reset}`);
    return res.QueueUrl;
  } catch {
    /* not found — create */
  }
  const attrs = spec.fifo
    ? { FifoQueue: "true", ContentBasedDeduplication: "true" }
    : undefined;
  const res = await sqs.send(
    new CreateQueueCommand({ QueueName: spec.name, Attributes: attrs }),
  );
  console.log(`${C.ok}+ ${spec.name}${spec.fifo ? " (FIFO)" : ""}${C.reset}`);
  return res.QueueUrl;
}

async function getArn(queueUrl) {
  const res = await sqs.send(
    new GetQueueAttributesCommand({ QueueUrl: queueUrl, AttributeNames: ["QueueArn"] }),
  );
  return res.Attributes?.QueueArn;
}

async function setRedrive(queueUrl, dlqUrl) {
  const dlqArn = await getArn(dlqUrl);
  if (!dlqArn) return;
  await sqs.send(
    new SetQueueAttributesCommand({
      QueueUrl: queueUrl,
      Attributes: {
        RedrivePolicy: JSON.stringify({
          deadLetterTargetArn: dlqArn,
          maxReceiveCount: "5",
        }),
      },
    }),
  );
}

async function sendBatch(queueUrl, count, isFifo, group) {
  if (count <= 0) return;
  // SQS SendMessageBatch caps at 10 entries per call.
  const total = Math.min(count, 100);
  for (let sent = 0; sent < total; ) {
    const batch = Math.min(10, total - sent);
    const entries = Array.from({ length: batch }, (_, i) => {
      const id = sent + i + 1;
      const body = JSON.stringify({
        event: "demo.message",
        seq: id,
        ts: new Date().toISOString(),
      });
      return {
        Id: `m${sent + i}`,
        MessageBody: body,
        ...(isFifo
          ? { MessageGroupId: group ?? "default", MessageDeduplicationId: randomUUID() }
          : {}),
      };
    });
    await sqs.send(new SendMessageBatchCommand({ QueueUrl: queueUrl, Entries: entries }));
    sent += batch;
  }
}

async function main() {
  // Pre-list so we can short-circuit if everything already exists.
  await sqs.send(new ListQueuesCommand({})).catch(() => null);

  const urlByName = new Map();
  for (const spec of QUEUES) {
    const url = await ensureQueue(spec);
    if (url) urlByName.set(spec.name, url);
  }
  // Wire redrive policies after all queues exist (DLQ must exist first).
  for (const spec of QUEUES) {
    if (!spec.redriveDlq) continue;
    const url = urlByName.get(spec.name);
    const dlqUrl = urlByName.get(spec.redriveDlq);
    if (url && dlqUrl) {
      await setRedrive(url, dlqUrl).catch((err) =>
        console.log(`${C.err}x redrive ${spec.name}→${spec.redriveDlq}: ${err.message}${C.reset}`),
      );
    }
  }
  // Seed messages so the live depth has something to read.
  for (const spec of QUEUES) {
    if (!spec.initialMessages) continue;
    const url = urlByName.get(spec.name);
    if (!url) continue;
    try {
      await sendBatch(url, spec.initialMessages, !!spec.fifo, spec.fifoGroup);
      console.log(`${C.ok}+ ${spec.name}: seeded ${spec.initialMessages} messages${C.reset}`);
    } catch (err) {
      console.log(`${C.err}x ${spec.name} seed: ${err.message}${C.reset}`);
    }
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
