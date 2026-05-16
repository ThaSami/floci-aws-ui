#!/usr/bin/env node
/**
 * Phase 3a — multipart-against-Floci smoke test.
 *
 * Verifies that `@aws-sdk/lib-storage` Upload (multipart) completes against
 * the running Floci instance and that the object round-trips cleanly.
 * LocalStack-compat multipart implementations have historically had edge
 * cases; we want to know before building the upload UX, not during.
 *
 * Usage:
 *   docker run --rm -p 4566:4566 floci/floci:latest    # in another shell
 *   npm run smoke:multipart                            # or node scripts/smoke-multipart-s3.mjs
 *
 *   FLOCI_ENDPOINT=http://localhost:4566   override endpoint
 *   FLOCI_SMOKE_SIZE_MB=7                  payload size (default 7 — forces 2 parts at 5 MB partSize)
 *   FLOCI_SMOKE_KEEP=1                     keep the bucket & object after the run for inspection
 */

import {
  CreateBucketCommand,
  DeleteBucketCommand,
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { Upload } from "@aws-sdk/lib-storage";
import { Readable } from "node:stream";
import { createHash, randomBytes } from "node:crypto";
import { performance } from "node:perf_hooks";
import process from "node:process";

const ENDPOINT = process.env.FLOCI_ENDPOINT ?? "http://localhost:4566";
const REGION = process.env.FLOCI_REGION ?? "us-east-1";
const SIZE_MB = Number(process.env.FLOCI_SMOKE_SIZE_MB ?? 7);
const SIZE_BYTES = SIZE_MB * 1024 * 1024;
const PART_SIZE = 5 * 1024 * 1024;
const BUCKET = `floci-smoke-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
const KEY = "smoke/multipart.bin";
const KEEP = process.env.FLOCI_SMOKE_KEEP === "1";

const C = {
  reset: "\x1b[0m",
  dim: "\x1b[2m",
  bold: "\x1b[1m",
  ok: "\x1b[32m",
  warn: "\x1b[33m",
  err: "\x1b[31m",
  cyan: "\x1b[36m",
};

function step(name) {
  const start = performance.now();
  process.stdout.write(`${C.dim}…${C.reset} ${name}`);
  return (status, suffix = "") => {
    const ms = Math.round(performance.now() - start);
    const tag =
      status === "ok"
        ? `${C.ok}✓${C.reset}`
        : status === "warn"
          ? `${C.warn}!${C.reset}`
          : `${C.err}✗${C.reset}`;
    process.stdout.write(`\r${tag} ${name} ${C.dim}${ms} ms${suffix ? ` · ${suffix}` : ""}${C.reset}\n`);
  };
}

function fmtBytes(b) {
  if (b < 1024) return `${b} B`;
  if (b < 1024 * 1024) return `${(b / 1024).toFixed(1)} KB`;
  return `${(b / 1024 / 1024).toFixed(2)} MB`;
}

async function main() {
  console.log(`${C.bold}Floci multipart smoke${C.reset}`);
  console.log(`  endpoint  ${C.cyan}${ENDPOINT}${C.reset}`);
  console.log(`  bucket    ${BUCKET}`);
  console.log(`  key       ${KEY}`);
  console.log(`  payload   ${SIZE_MB} MB (forces multipart at ${PART_SIZE / 1024 / 1024} MB partSize)`);
  console.log();

  const s3 = new S3Client({
    endpoint: ENDPOINT,
    region: REGION,
    forcePathStyle: true,
    credentials: { accessKeyId: "test", secretAccessKey: "test" },
  });

  // Pre-flight: is Floci reachable at all? Short timeout so a missing Floci
  // bails in seconds, not the OS connect-timeout default (~10 s on Linux).
  const probe = step("reachability");
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 3000);
    const res = await fetch(`${ENDPOINT}/_localstack/health`, {
      signal: ctrl.signal,
    }).catch(() => null);
    clearTimeout(t);
    if (!res || !res.ok) {
      probe("err", `no /_localstack/health (${res ? res.status : "no response"})`);
      console.log(`\n${C.err}Floci doesn't look like it's listening at ${ENDPOINT}.${C.reset}`);
      console.log(`Start it with: ${C.cyan}docker run --rm -p 4566:4566 floci/floci:latest${C.reset}`);
      process.exit(2);
    }
    probe("ok", `${res.status}`);
  } catch (err) {
    probe("err", err.message);
    process.exit(2);
  }

  // Generate payload — random bytes so compression can't hide bugs.
  const genStep = step(`generate ${SIZE_MB} MB payload`);
  const payload = randomBytes(SIZE_BYTES);
  const expectedHash = createHash("sha256").update(payload).digest("hex");
  genStep("ok", `sha256 ${expectedHash.slice(0, 12)}…`);

  // Create bucket.
  const create = step(`create bucket ${BUCKET}`);
  try {
    await s3.send(new CreateBucketCommand({ Bucket: BUCKET }));
    create("ok");
  } catch (err) {
    create("err", `${err.name}: ${err.message}`);
    process.exit(1);
  }

  let cleanupNeeded = true;
  const cleanup = async () => {
    if (!cleanupNeeded || KEEP) return;
    cleanupNeeded = false;
    try {
      await s3.send(new DeleteObjectCommand({ Bucket: BUCKET, Key: KEY }));
    } catch {}
    try {
      await s3.send(new DeleteBucketCommand({ Bucket: BUCKET }));
    } catch {}
  };
  process.on("SIGINT", async () => {
    await cleanup();
    process.exit(130);
  });

  // Multipart upload.
  const upload = step(`multipart upload (~${Math.ceil(SIZE_BYTES / PART_SIZE)} parts)`);
  let parts = 0;
  try {
    const u = new Upload({
      client: s3,
      params: { Bucket: BUCKET, Key: KEY, Body: Readable.from(payload) },
      partSize: PART_SIZE,
      queueSize: 4,
      leavePartsOnError: false,
    });
    u.on("httpUploadProgress", (p) => {
      if (p.part) parts = Math.max(parts, p.part);
    });
    const res = await u.done();
    const eTag = res.ETag?.replaceAll('"', "") ?? "";
    upload("ok", `${parts} parts · ETag ${eTag.slice(0, 16)}${eTag.length > 16 ? "…" : ""}`);
    if (!eTag.includes("-")) {
      console.log(
        `  ${C.warn}!${C.reset} ${C.warn}ETag has no -<partCount> suffix${C.reset} — real S3 emits "<md5>-<n>" for multipart objects. Floci differs here. Capture in FLOCI_QUIRKS.md.`,
      );
    }
  } catch (err) {
    upload("err", `${err.name}: ${err.message}`);
    await cleanup();
    process.exit(1);
  }

  // Head object — size matches?
  const head = step("head object");
  try {
    const res = await s3.send(new HeadObjectCommand({ Bucket: BUCKET, Key: KEY }));
    if (res.ContentLength !== SIZE_BYTES) {
      head("err", `size mismatch: head=${res.ContentLength} expected=${SIZE_BYTES}`);
      await cleanup();
      process.exit(1);
    }
    head("ok", fmtBytes(res.ContentLength));
  } catch (err) {
    head("err", `${err.name}: ${err.message}`);
    await cleanup();
    process.exit(1);
  }

  // Round-trip — fetch the bytes back and re-hash.
  const get = step("round-trip read + sha256");
  try {
    const res = await s3.send(new GetObjectCommand({ Bucket: BUCKET, Key: KEY }));
    const body = res.Body;
    if (!body) throw new Error("missing Body");
    const hash = createHash("sha256");
    let total = 0;
    for await (const chunk of body) {
      hash.update(chunk);
      total += chunk.length;
    }
    const got = hash.digest("hex");
    if (total !== SIZE_BYTES || got !== expectedHash) {
      get(
        "err",
        `bytes=${total}/${SIZE_BYTES} hash ${got.slice(0, 12)}… vs ${expectedHash.slice(0, 12)}…`,
      );
      await cleanup();
      process.exit(1);
    }
    get("ok", `${fmtBytes(total)} · hashes match`);
  } catch (err) {
    get("err", `${err.name}: ${err.message}`);
    await cleanup();
    process.exit(1);
  }

  await cleanup();
  if (KEEP) {
    console.log(
      `\n${C.warn}!${C.reset} FLOCI_SMOKE_KEEP=1 — bucket ${BUCKET} and object ${KEY} were not deleted.`,
    );
  }

  console.log(`\n${C.ok}${C.bold}PASS${C.reset} — Floci handled multipart cleanly.`);
}

main().catch((err) => {
  console.error(`\n${C.err}fatal${C.reset}: ${err.stack ?? err}`);
  process.exit(1);
});
