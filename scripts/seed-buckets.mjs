#!/usr/bin/env node
/**
 * Quick seed: creates a handful of buckets on the running Floci so the UI
 * has something to render during development. Idempotent — already-existing
 * buckets are ignored.
 *
 *   npm run seed:buckets               # uses http://localhost:4566
 *   FLOCI_ENDPOINT=… node scripts/seed-buckets.mjs
 */

import {
  CreateBucketCommand,
  ListBucketsCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import process from "node:process";

const ENDPOINT = process.env.FLOCI_ENDPOINT ?? "http://localhost:4566";

const SEEDS = [
  { name: "floci-images-dev", region: "us-east-1" },
  { name: "analytics-staging-2025", region: "us-east-1" },
  { name: "user-uploads-test", region: "us-east-1" },
  { name: "terraform-state-local", region: "us-east-1" },
  { name: "log-archive-2024", region: "us-west-2" },
  { name: "preview-thumbnails", region: "eu-west-1" },
  { name: "invoice-pdfs-q3", region: "us-east-1" },
  { name: "cdn-static", region: "us-east-1" },
];

const s3 = new S3Client({
  endpoint: ENDPOINT,
  region: "us-east-1",
  forcePathStyle: true,
  credentials: { accessKeyId: "test", secretAccessKey: "test" },
});

const C = { ok: "\x1b[32m", skip: "\x1b[2m", err: "\x1b[31m", reset: "\x1b[0m" };

async function main() {
  const existing = new Set(
    (await s3.send(new ListBucketsCommand({}))).Buckets?.map((b) => b.Name) ?? [],
  );

  for (const seed of SEEDS) {
    if (existing.has(seed.name)) {
      console.log(`${C.skip}- ${seed.name} (exists)${C.reset}`);
      continue;
    }
    try {
      await s3.send(
        new CreateBucketCommand({
          Bucket: seed.name,
          ...(seed.region === "us-east-1"
            ? {}
            : {
                CreateBucketConfiguration: {
                  LocationConstraint: seed.region,
                },
              }),
        }),
      );
      console.log(`${C.ok}+ ${seed.name} (${seed.region})${C.reset}`);
    } catch (err) {
      console.log(`${C.err}x ${seed.name}: ${err.message}${C.reset}`);
    }
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
