#!/usr/bin/env node
/**
 * Smoke test: verify Floci's EC2 support before building UI against it.
 *
 * Usage:
 *   node scripts/smoke-ec2.mjs
 *   FLOCI_ENDPOINT=http://floci:4566 node scripts/smoke-ec2.mjs
 */

import { EC2Client, RunInstancesCommand, DescribeInstancesCommand, TerminateInstancesCommand } from "@aws-sdk/client-ec2";

const endpoint = process.env.FLOCI_ENDPOINT ?? "http://localhost:4566";
const region = process.env.AWS_DEFAULT_REGION ?? "us-east-1";

const ec2 = new EC2Client({
  endpoint,
  region,
  credentials: { accessKeyId: "test", secretAccessKey: "test" },
});

async function probe() {
  console.log(`→ Probing ${endpoint} …`);
  const res = await fetch(`${endpoint}/_localstack/health`, { method: "GET" });
  if (!res.ok) throw new Error(`Health check failed: ${res.status}`);
  console.log("  ✓ Floci is reachable");
}

async function run() {
  console.log("→ RunInstances (ami-amazonlinux2023 / t2.micro) …");
  const run = await ec2.send(
    new RunInstancesCommand({
      ImageId: "ami-amazonlinux2023",
      InstanceType: "t2.micro",
      MinCount: 1,
      MaxCount: 1,
    }),
  );
  const id = run.Instances?.[0]?.InstanceId;
  if (!id) throw new Error("RunInstances returned no InstanceId");
  console.log(`  ✓ Launched ${id}`);
  return id;
}

async function poll(id) {
  console.log("→ Polling DescribeInstances until running …");
  const start = Date.now();
  for (let i = 0; i < 30; i++) {
    const res = await ec2.send(new DescribeInstancesCommand({ InstanceIds: [id] }));
    const state = res.Reservations?.[0]?.Instances?.[0]?.State?.Name;
    if (state === "running") {
      const elapsed = Date.now() - start;
      console.log(`  ✓ Running after ${elapsed} ms`);
      return elapsed;
    }
    if (state === "terminated" || state === "shutting-down") {
      throw new Error(`Instance entered ${state} before reaching running`);
    }
    await new Promise((r) => setTimeout(r, 1000));
  }
  throw new Error("Instance did not reach running within 30 s");
}

async function terminate(id) {
  console.log("→ TerminateInstances …");
  await ec2.send(new TerminateInstancesCommand({ InstanceIds: [id] }));
  console.log("  ✓ Terminate sent");
  for (let i = 0; i < 15; i++) {
    const res = await ec2.send(new DescribeInstancesCommand({ InstanceIds: [id] }));
    const state = res.Reservations?.[0]?.Instances?.[0]?.State?.Name;
    if (state === "terminated") {
      console.log("  ✓ Confirmed terminated");
      return;
    }
    await new Promise((r) => setTimeout(r, 1000));
  }
  throw new Error("Instance did not reach terminated within 15 s");
}

async function main() {
  try {
    await probe();
    const id = await run();
    const elapsed = await poll(id);
    await terminate(id);
    console.log(`\n✓ Smoke passed — cold-start latency ${elapsed} ms`);
    process.exit(0);
  } catch (err) {
    console.error("\n✗ Smoke failed:", err.message ?? err);
    process.exit(1);
  }
}

main();
