"use client";

import {
  CreateQueueCommand,
  DeleteQueueCommand,
  GetQueueAttributesCommand,
  ListQueuesCommand,
  PurgeQueueCommand,
} from "@aws-sdk/client-sqs";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSqsClient } from "@/lib/aws/clients";
import { useEndpoint } from "@/components/endpoint-provider";
import { rewriteFlociUrl } from "@/lib/floci/rewriteUrl";

export type QueueType = "Standard" | "FIFO";

export interface QueueRow {
  /** Last segment of the rewritten URL — what we show in tables / breadcrumbs. */
  name: string;
  /** Original URL Floci returned, used as the QueueUrl for API calls. */
  apiUrl: string;
  /** Same URL but with host swapped to the user's displayEndpoint (for display + copy). */
  displayUrl: string;
  type: QueueType;
  depth: number;
  inFlight: number;
  delayed: number;
  createdAt?: Date;
  visibilityTimeoutSec: number;
  retentionSec: number;
  /** True if some other queue's RedrivePolicy points at this one. */
  isDlq: boolean;
  /** Name of the DLQ this queue redrives to, if any. */
  dlqName?: string;
  /** Max receive count from this queue's RedrivePolicy. */
  maxReceiveCount?: number;
  arn?: string;
  /** Raw attribute map — every GetQueueAttributes(All) field, untransformed. */
  raw: Record<string, string>;
}

const QUEUES_KEY = ["sqs", "queues"] as const;

function nameOf(url: string): string {
  const idx = url.lastIndexOf("/");
  return idx >= 0 ? url.slice(idx + 1) : url;
}

interface RedrivePolicy {
  deadLetterTargetArn?: string;
  maxReceiveCount?: number | string;
}

export function useQueues(autoRefresh: boolean) {
  const sqs = useSqsClient();
  const { displayEndpoint } = useEndpoint();
  return useQuery({
    queryKey: QUEUES_KEY,
    queryFn: async ({ signal }): Promise<QueueRow[]> => {
      const list = await sqs.send(new ListQueuesCommand({ MaxResults: 1000 }), {
        abortSignal: signal,
      });
      const urls = list.QueueUrls ?? [];

      const enriched = await Promise.all(
        urls.map(async (apiUrl) => {
          try {
            const res = await sqs.send(
              new GetQueueAttributesCommand({
                QueueUrl: apiUrl,
                AttributeNames: ["All"],
              }),
              { abortSignal: signal },
            );
            return { apiUrl, attrs: res.Attributes ?? {} };
          } catch {
            return { apiUrl, attrs: {} as Record<string, string> };
          }
        }),
      );

      // Map ARN → name so we can resolve RedrivePolicy targets.
      const nameByArn = new Map<string, string>();
      for (const { apiUrl, attrs } of enriched) {
        const arn = attrs.QueueArn;
        if (arn) nameByArn.set(arn, nameOf(apiUrl));
      }

      const rows: QueueRow[] = enriched.map(({ apiUrl, attrs }) => {
        const displayUrl = rewriteFlociUrl(apiUrl, displayEndpoint);
        const name = nameOf(displayUrl);
        const type: QueueType =
          attrs.FifoQueue === "true" || name.endsWith(".fifo") ? "FIFO" : "Standard";

        let dlqName: string | undefined;
        let maxReceiveCount: number | undefined;
        if (attrs.RedrivePolicy) {
          try {
            const rp = JSON.parse(attrs.RedrivePolicy) as RedrivePolicy;
            if (rp.deadLetterTargetArn) dlqName = nameByArn.get(rp.deadLetterTargetArn);
            if (rp.maxReceiveCount !== undefined) {
              maxReceiveCount = Number(rp.maxReceiveCount);
            }
          } catch {
            // ignore parse failures
          }
        }

        const createdSec = attrs.CreatedTimestamp ? Number(attrs.CreatedTimestamp) : NaN;
        return {
          name,
          apiUrl,
          displayUrl,
          type,
          depth: Number(attrs.ApproximateNumberOfMessages ?? 0),
          inFlight: Number(attrs.ApproximateNumberOfMessagesNotVisible ?? 0),
          delayed: Number(attrs.ApproximateNumberOfMessagesDelayed ?? 0),
          createdAt: Number.isFinite(createdSec) ? new Date(createdSec * 1000) : undefined,
          visibilityTimeoutSec: Number(attrs.VisibilityTimeout ?? 30),
          retentionSec: Number(attrs.MessageRetentionPeriod ?? 345600),
          isDlq: false,
          dlqName,
          maxReceiveCount,
          arn: attrs.QueueArn,
          raw: attrs,
        };
      });

      // Second pass: mark a queue as a DLQ if it appears as someone's
      // deadLetterTargetArn.
      const dlqNames = new Set<string>();
      for (const r of rows) if (r.dlqName) dlqNames.add(r.dlqName);
      for (const r of rows) if (dlqNames.has(r.name)) r.isDlq = true;

      return rows;
    },
    staleTime: 2_000,
    refetchInterval: autoRefresh ? 5_000 : false,
    refetchIntervalInBackground: false,
  });
}

export interface CreateQueueInput {
  name: string;
  fifo: boolean;
  contentBasedDeduplication?: boolean;
}

export function useCreateQueue() {
  const sqs = useSqsClient();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ name, fifo, contentBasedDeduplication }: CreateQueueInput) => {
      const attrs: Record<string, string> = {};
      if (fifo) {
        attrs.FifoQueue = "true";
        if (contentBasedDeduplication) attrs.ContentBasedDeduplication = "true";
      }
      const res = await sqs.send(
        new CreateQueueCommand({
          QueueName: name,
          Attributes: Object.keys(attrs).length > 0 ? attrs : undefined,
        }),
      );
      return { name, queueUrl: res.QueueUrl ?? "" };
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: QUEUES_KEY });
    },
  });
}

export function useDeleteQueue() {
  const sqs = useSqsClient();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (queueUrl: string) => {
      await sqs.send(new DeleteQueueCommand({ QueueUrl: queueUrl }));
      return queueUrl;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: QUEUES_KEY });
    },
  });
}

export function usePurgeQueue() {
  const sqs = useSqsClient();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (queueUrl: string) => {
      await sqs.send(new PurgeQueueCommand({ QueueUrl: queueUrl }));
      return queueUrl;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: QUEUES_KEY });
    },
  });
}
