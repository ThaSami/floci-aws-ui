import { describe, expect, it } from "vitest";
import {
  looksLikeFlociUrl,
  rewriteFlociUrl,
} from "@/lib/floci/rewriteUrl";

describe("rewriteFlociUrl", () => {
  it("swaps the docker-internal floci hostname for the user's endpoint", () => {
    const out = rewriteFlociUrl(
      "http://floci:4566/000000000000/order-events.fifo",
      "http://localhost:4566",
    );
    expect(out).toBe("http://localhost:4566/000000000000/order-events.fifo");
  });

  it("preserves path, query, and hash", () => {
    const out = rewriteFlociUrl(
      "http://floci:4566/bucket/key?versionId=abc#frag",
      "http://localhost:4566",
    );
    expect(out).toBe("http://localhost:4566/bucket/key?versionId=abc#frag");
  });

  it("upgrades scheme when the public endpoint is https", () => {
    const out = rewriteFlociUrl(
      "http://floci:4566/q",
      "https://floci.example.com",
    );
    expect(out.startsWith("https://floci.example.com/")).toBe(true);
  });

  it("rewrites against a non-standard port in the public endpoint", () => {
    const out = rewriteFlociUrl(
      "http://floci:4566/q",
      "http://localhost:9999",
    );
    expect(out).toBe("http://localhost:9999/q");
  });

  it("passes the URL through unchanged on invalid input", () => {
    expect(rewriteFlociUrl("", "http://localhost:4566")).toBe("");
    expect(rewriteFlociUrl("not a url", "http://localhost:4566")).toBe(
      "not a url",
    );
  });

  it("doesn't crash on an invalid public endpoint", () => {
    const out = rewriteFlociUrl(
      "http://floci:4566/q",
      "not-an-endpoint",
    );
    // We expect a graceful pass-through here, not an exception.
    expect(out).toBe("http://floci:4566/q");
  });
});

describe("looksLikeFlociUrl", () => {
  it("recognises 4566 ports", () => {
    expect(looksLikeFlociUrl("http://anywhere:4566/x")).toBe(true);
    expect(looksLikeFlociUrl("https://example.com:4566/x")).toBe(true);
  });

  it("recognises the canonical docker-internal hostname", () => {
    expect(looksLikeFlociUrl("http://floci/x")).toBe(true);
    expect(looksLikeFlociUrl("http://floci:3000/x")).toBe(true);
  });

  it("recognises bare single-label hostnames as docker-internal", () => {
    expect(looksLikeFlociUrl("http://api/x")).toBe(true);
  });

  it("does not flag localhost or IPs", () => {
    expect(looksLikeFlociUrl("http://localhost:3000/x")).toBe(false);
    expect(looksLikeFlociUrl("http://127.0.0.1:3000/x")).toBe(false);
  });

  it("does not flag fully-qualified hostnames on non-4566 ports", () => {
    expect(looksLikeFlociUrl("https://example.com/x")).toBe(false);
  });

  it("returns false for invalid URLs", () => {
    expect(looksLikeFlociUrl("not a url")).toBe(false);
    expect(looksLikeFlociUrl("")).toBe(false);
  });
});
