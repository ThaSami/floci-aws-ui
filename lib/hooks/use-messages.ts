"use client";

import {
  ChangeMessageVisibilityCommand,
  DeleteMessageCommand,
  ReceiveMessageCommand,
  SendMessageCommand,
  StartMessageMoveTaskCommand,
  type MessageAttributeValue,
} from "@aws-sdk/client-sqs";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useSqsClient } from "@/lib/aws/clients";

export type MessageAttrType = "String" | "Number" | "Binary";

export interface SendAttribute {
  key: string;
  value: string;
  type: MessageAttrType;
}

export interface SendMessageInput {
  queueUrl: string;
  body: string;
  /** Optional message attributes (SQS metadata, separate from the body). */
  attributes?: SendAttribute[];
  /** Standard queues only — seconds to delay visibility (0-900). */
  delaySeconds?: number;
  /** FIFO only — required. */
  messageGroupId?: string;
  /** FIFO only — required unless ContentBasedDeduplication is on. */
  messageDeduplicationId?: string;
}

export interface ReceiveInput {
  queueUrl: string;
  /** 1..10 per SQS. */
  maxNumberOfMessages: number;
  /** 0..20 — long-poll window. */
  waitTimeSeconds: number;
  /** Visibility timeout for this receive (overrides queue default). 0 = peek. */
  visibilityTimeout: number;
}

export interface ReceivedMessage {
  messageId: string;
  body: string;
  receiptHandle: string;
  md5OfBody?: string;
  attributes: Record<string, string>;
  messageAttributes: Record<string, { stringValue?: string; dataType: string }>;
  /** When we received it (local clock) — used to compute visibility countdown. */
  receivedAt: number;
  /** Visibility timeout used in the receive call (seconds). */
  visibilityTimeoutSec: number;
}

function toSdkAttributes(
  attrs: SendAttribute[] | undefined,
): Record<string, MessageAttributeValue> | undefined {
  if (!attrs || attrs.length === 0) return undefined;
  const out: Record<string, MessageAttributeValue> = {};
  for (const a of attrs) {
    if (!a.key.trim()) continue;
    out[a.key] = { DataType: a.type, StringValue: a.value };
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

export function useSendMessage() {
  const sqs = useSqsClient();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: SendMessageInput) => {
      const res = await sqs.send(
        new SendMessageCommand({
          QueueUrl: input.queueUrl,
          MessageBody: input.body,
          MessageAttributes: toSdkAttributes(input.attributes),
          DelaySeconds: input.delaySeconds,
          MessageGroupId: input.messageGroupId,
          MessageDeduplicationId: input.messageDeduplicationId,
        }),
      );
      return { messageId: res.MessageId ?? "", sequenceNumber: res.SequenceNumber };
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["sqs", "queues"] });
    },
  });
}

export function useReceiveMessages() {
  const sqs = useSqsClient();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: ReceiveInput): Promise<ReceivedMessage[]> => {
      const res = await sqs.send(
        new ReceiveMessageCommand({
          QueueUrl: input.queueUrl,
          MaxNumberOfMessages: input.maxNumberOfMessages,
          WaitTimeSeconds: input.waitTimeSeconds,
          VisibilityTimeout: input.visibilityTimeout,
          AttributeNames: ["All"],
          MessageAttributeNames: ["All"],
        }),
      );
      const now = Date.now();
      return (res.Messages ?? []).map((m) => ({
        messageId: m.MessageId ?? "",
        body: m.Body ?? "",
        receiptHandle: m.ReceiptHandle ?? "",
        md5OfBody: m.MD5OfBody,
        attributes: (m.Attributes ?? {}) as Record<string, string>,
        messageAttributes: Object.fromEntries(
          Object.entries(m.MessageAttributes ?? {}).map(([k, v]) => [
            k,
            { stringValue: v.StringValue, dataType: v.DataType ?? "String" },
          ]),
        ),
        receivedAt: now,
        visibilityTimeoutSec: input.visibilityTimeout,
      }));
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["sqs", "queues"] });
    },
  });
}

export function useDeleteMessage() {
  const sqs = useSqsClient();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: { queueUrl: string; receiptHandle: string }) => {
      await sqs.send(
        new DeleteMessageCommand({
          QueueUrl: input.queueUrl,
          ReceiptHandle: input.receiptHandle,
        }),
      );
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["sqs", "queues"] });
    },
  });
}

export interface StartRedriveInput {
  /** ARN of the source queue — typically a DLQ. */
  sourceArn: string;
  /**
   * ARN of the destination queue. Omit to send messages back to the original
   * queues they came from (AWS reads this from the body of the DLQ message).
   */
  destinationArn?: string;
  /** Optional throttle on the move task. Omit to let SQS auto-rate. */
  maxNumberOfMessagesPerSecond?: number;
}

export function useStartMessageMoveTask() {
  const sqs = useSqsClient();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: StartRedriveInput) => {
      const res = await sqs.send(
        new StartMessageMoveTaskCommand({
          SourceArn: input.sourceArn,
          DestinationArn: input.destinationArn,
          MaxNumberOfMessagesPerSecond: input.maxNumberOfMessagesPerSecond,
        }),
      );
      return { taskHandle: res.TaskHandle ?? "" };
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["sqs", "queues"] });
    },
  });
}

export function useReturnMessage() {
  const sqs = useSqsClient();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: { queueUrl: string; receiptHandle: string }) => {
      // VisibilityTimeout=0 makes the message immediately visible again.
      await sqs.send(
        new ChangeMessageVisibilityCommand({
          QueueUrl: input.queueUrl,
          ReceiptHandle: input.receiptHandle,
          VisibilityTimeout: 0,
        }),
      );
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["sqs", "queues"] });
    },
  });
}
