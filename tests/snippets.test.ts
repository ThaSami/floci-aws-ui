import { describe, expect, it } from "vitest";
import {
  SNIPPET_TOPICS,
  getSnippetTopic,
} from "@/lib/snippets/registry";
import {
  LANGUAGE_LABELS,
  type Language,
  type SnippetContext,
} from "@/lib/snippets/types";

const LANGUAGES: Language[] = ["boto3", "js-v3", "java-v2", "cli"];

const BASE_CTX: SnippetContext = {
  endpoint: "http://localhost:4566",
  region: "us-east-1",
};

describe("snippet registry — shape", () => {
  it("registers a non-empty topic list", () => {
    expect(SNIPPET_TOPICS.length).toBeGreaterThan(0);
  });

  it("has unique topic ids", () => {
    const ids = SNIPPET_TOPICS.map((t) => t.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("covers every language for every topic", () => {
    for (const t of SNIPPET_TOPICS) {
      for (const l of LANGUAGES) {
        expect(t.render[l], `${t.id} / ${l}`).toBeTypeOf("function");
      }
    }
  });

  it("declares a label for every language", () => {
    for (const l of LANGUAGES) {
      expect(LANGUAGE_LABELS[l]).toBeTruthy();
    }
  });

  it("resolves topics by id", () => {
    for (const t of SNIPPET_TOPICS) {
      expect(getSnippetTopic(t.id)?.id).toBe(t.id);
    }
    expect(getSnippetTopic("does-not-exist")).toBeUndefined();
  });
});

describe("snippet rendering — endpoint + region propagation", () => {
  it("embeds endpoint and region in every render", () => {
    for (const t of SNIPPET_TOPICS) {
      for (const l of LANGUAGES) {
        const out = t.render[l](BASE_CTX);
        expect(out, `${t.id} / ${l} missing endpoint`).toContain(
          "http://localhost:4566",
        );
        expect(out, `${t.id} / ${l} missing region`).toContain("us-east-1");
      }
    }
  });

  it("threads bucket + prefix through S3 topics", () => {
    const ctx = {
      ...BASE_CTX,
      bucket: "snippet-bucket",
      prefix: "snippet-prefix/",
    };
    const listObjects = getSnippetTopic("s3-list-objects");
    expect(listObjects).toBeDefined();
    for (const l of LANGUAGES) {
      const out = listObjects!.render[l](ctx);
      expect(out).toContain("snippet-bucket");
      // The CLI sniff may inline the prefix as a flag; everywhere else it lands
      // as a key/value pair — assert presence rather than position.
      expect(out).toContain("snippet-prefix/");
    }
  });

  it("threads queueUrl + queueName into SQS send", () => {
    const ctx = {
      ...BASE_CTX,
      queueUrl: "http://localhost:4566/000000000000/snippet-queue",
      queueName: "snippet-queue",
    };
    const send = getSnippetTopic("sqs-send-message");
    expect(send).toBeDefined();
    for (const l of LANGUAGES) {
      const out = send!.render[l](ctx);
      expect(out).toContain("snippet-queue");
    }
  });

  it("emits FIFO-specific fields only when fifo=true", () => {
    const create = getSnippetTopic("sqs-create-queue");
    const send = getSnippetTopic("sqs-send-message");
    expect(create && send).toBeTruthy();

    const standardCreate = create!.render["cli"](BASE_CTX);
    expect(standardCreate).not.toMatch(/FifoQueue=true/);

    const fifoCreate = create!.render["cli"]({ ...BASE_CTX, fifo: true });
    expect(fifoCreate).toMatch(/FifoQueue=true/);
    expect(fifoCreate).toMatch(/ContentBasedDeduplication=true/);

    const standardSend = send!.render["js-v3"]({
      ...BASE_CTX,
      queueUrl: "http://localhost:4566/000000000000/q",
    });
    expect(standardSend).not.toMatch(/MessageGroupId/);

    const fifoSend = send!.render["js-v3"]({
      ...BASE_CTX,
      queueUrl: "http://localhost:4566/000000000000/q.fifo",
      fifo: true,
    });
    expect(fifoSend).toMatch(/MessageGroupId/);
    expect(fifoSend).toMatch(/MessageDeduplicationId/);
  });

  it("falls back to sane defaults when bucket / queue are missing", () => {
    const putObject = getSnippetTopic("s3-put-object");
    expect(putObject).toBeDefined();
    const out = putObject!.render["cli"](BASE_CTX);
    // Default placeholder used when bucket is absent.
    expect(out).toMatch(/s3:\/\/my-bucket\//);
  });
});
