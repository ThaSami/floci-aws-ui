#!/usr/bin/env node
/**
 * Seeds sample objects into the floci-images-dev bucket on the running
 * Floci so the populated /s3 object browser has variety to render
 * (folders, file types, storage classes). Idempotent — objects already
 * present are skipped.
 *
 *   npm run seed:objects
 *   FLOCI_ENDPOINT=… node scripts/seed-objects.mjs
 *
 * Synthetic payloads only — these are placeholder bytes, not real images.
 */

import {
  CreateBucketCommand,
  HeadObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { randomBytes } from "node:crypto";
import process from "node:process";

const ENDPOINT = process.env.FLOCI_ENDPOINT ?? "http://localhost:4566";
const BUCKET = process.env.FLOCI_SEED_BUCKET ?? "floci-images-dev";

const s3 = new S3Client({
  endpoint: ENDPOINT,
  region: "us-east-1",
  forcePathStyle: true,
  credentials: { accessKeyId: "test", secretAccessKey: "test" },
});

const FAKE_PNG = Buffer.concat([
  // 8-byte PNG signature so File preview can sniff it later.
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  randomBytes(2048),
]);
const FAKE_JPG = Buffer.concat([
  Buffer.from([0xff, 0xd8, 0xff, 0xe0]),
  randomBytes(3072),
]);
const FAKE_MP4 = randomBytes(64 * 1024);

const SEEDS = [
  { key: "logo.png", body: FAKE_PNG, type: "image/png" },
  { key: "hero-banner.jpg", body: FAKE_JPG, type: "image/jpeg" },
  {
    key: "manifest.json",
    body: Buffer.from(
      JSON.stringify(
        {
          name: "floci-images-dev",
          version: "0.1.0",
          updatedAt: new Date().toISOString(),
          assets: ["logo.png", "hero-banner.jpg"],
        },
        null,
        2,
      ),
    ),
    type: "application/json",
  },
  {
    key: "README.txt",
    body: Buffer.from(
      "floci-images-dev\n----------------\n" +
        "Demo bucket for the Floci UI prototype. Synthetic objects only.\n",
    ),
    type: "text/plain",
  },
  { key: "avatars/alex.png", body: FAKE_PNG, type: "image/png" },
  { key: "avatars/jamie.jpg", body: FAKE_JPG, type: "image/jpeg" },
  { key: "avatars/mira.png", body: FAKE_PNG, type: "image/png" },
  { key: "avatars/sam-2.webp", body: randomBytes(1500), type: "image/webp" },
  { key: "screenshots/console-light.png", body: FAKE_PNG, type: "image/png" },
  { key: "screenshots/console-dark.png", body: FAKE_PNG, type: "image/png" },
  {
    key: "screenshots/demo-1080p.mp4",
    body: FAKE_MP4,
    type: "video/mp4",
  },
  // Storage-class variety — thumbnails marked as ONEZONE_IA so the pill colour
  // shows up in the table.
  { key: "thumbnails/thumb-001.png", body: FAKE_PNG, type: "image/png", storage: "ONEZONE_IA" },
  { key: "thumbnails/thumb-002.png", body: FAKE_PNG, type: "image/png", storage: "ONEZONE_IA" },
  { key: "thumbnails/thumb-003.png", body: FAKE_PNG, type: "image/png", storage: "ONEZONE_IA" },
  { key: "thumbnails/thumb-004.png", body: FAKE_PNG, type: "image/png", storage: "ONEZONE_IA" },
  { key: "thumbnails/thumb-005.png", body: FAKE_PNG, type: "image/png", storage: "ONEZONE_IA" },
];

const C = { ok: "\x1b[32m", skip: "\x1b[2m", err: "\x1b[31m", reset: "\x1b[0m" };

async function ensureBucket() {
  try {
    await s3.send(new CreateBucketCommand({ Bucket: BUCKET }));
    console.log(`${C.ok}+ bucket ${BUCKET}${C.reset}`);
  } catch (err) {
    const name = err.name || err.Code;
    if (name === "BucketAlreadyOwnedByYou" || name === "BucketAlreadyExists") {
      console.log(`${C.skip}- bucket ${BUCKET} (exists)${C.reset}`);
    } else {
      throw err;
    }
  }
}

async function main() {
  await ensureBucket();
  for (const seed of SEEDS) {
    try {
      await s3.send(new HeadObjectCommand({ Bucket: BUCKET, Key: seed.key }));
      console.log(`${C.skip}- ${seed.key} (exists)${C.reset}`);
      continue;
    } catch {
      /* not found — proceed to put */
    }
    try {
      await s3.send(
        new PutObjectCommand({
          Bucket: BUCKET,
          Key: seed.key,
          Body: seed.body,
          ContentType: seed.type,
          ...(seed.storage ? { StorageClass: seed.storage } : {}),
        }),
      );
      const tag = seed.storage ? ` [${seed.storage}]` : "";
      console.log(`${C.ok}+ ${seed.key}${tag}${C.reset}`);
    } catch (err) {
      console.log(`${C.err}x ${seed.key}: ${err.message}${C.reset}`);
    }
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
