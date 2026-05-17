#!/usr/bin/env node
/**
 * Seed 3–5 demo EC2 instances of varied types and states.
 * Idempotent: if instances with our seeded names already exist, reuse them.
 *
 * Usage:
 *   node scripts/seed-ec2.mjs
 *   FLOCI_ENDPOINT=http://floci:4566 node scripts/seed-ec2.mjs
 */

import { EC2Client, DescribeInstancesCommand, RunInstancesCommand, CreateTagsCommand } from "@aws-sdk/client-ec2";

const endpoint = process.env.FLOCI_ENDPOINT ?? "http://localhost:4566";
const region = process.env.AWS_DEFAULT_REGION ?? "us-east-1";

const ec2 = new EC2Client({
  endpoint,
  region,
  credentials: { accessKeyId: "test", secretAccessKey: "test" },
});

const SEED_SPECS = [
  { name: "floci-web", ami: "ami-amazonlinux2023", type: "t2.micro" },
  { name: "floci-worker", ami: "ami-ubuntu2204", type: "t2.small" },
  { name: "floci-cache", ami: "ami-alpine", type: "t3.micro" },
  { name: "floci-build", ami: "ami-debian12", type: "t3.small" },
  { name: "floci-legacy", ami: "ami-amazonlinux2", type: "t2.medium" },
];

async function listExisting() {
  const res = await ec2.send(new DescribeInstancesCommand({}));
  const instances = [];
  for (const r of res.Reservations ?? []) {
    for (const inst of r.Instances ?? []) {
      const name = inst.Tags?.find((t) => t.Key === "Name")?.Value;
      if (name) instances.push({ id: inst.InstanceId, name });
    }
  }
  return instances;
}

async function launch(spec) {
  const run = await ec2.send(
    new RunInstancesCommand({
      ImageId: spec.ami,
      InstanceType: spec.type,
      MinCount: 1,
      MaxCount: 1,
      TagSpecifications: [
        {
          ResourceType: "instance",
          Tags: [
            { Key: "Name", Value: spec.name },
            { Key: "floci:seeded", Value: "true" },
          ],
        },
      ],
    }),
  );
  const id = run.Instances?.[0]?.InstanceId;
  console.log(`  ✓ Launched ${id} — ${spec.name} (${spec.type}, ${spec.ami})`);
  return id;
}

async function main() {
  console.log(`→ Seeding EC2 instances at ${endpoint}`);
  const existing = await listExisting();
  const existingNames = new Set(existing.map((e) => e.name));

  for (const spec of SEED_SPECS) {
    if (existingNames.has(spec.name)) {
      const id = existing.find((e) => e.name === spec.name)?.id;
      console.log(`  • ${spec.name} already exists (${id}), skipping`);
      continue;
    }
    await launch(spec);
  }

  console.log("✓ EC2 seed complete.");
}

main().catch((err) => {
  console.error("✗ Seed failed:", err.message ?? err);
  process.exit(1);
});
