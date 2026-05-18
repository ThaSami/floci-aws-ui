#!/usr/bin/env node
/**
 * Seeds VPCs + security groups + a handful of representative rules so the
 * Networking surface has something tasteful to render in dev / demo.
 *
 * Idempotent — VPCs are matched by Name tag, SGs by (GroupName, VpcId), rules
 * by best-effort comparison of permission shape. Re-running is safe.
 *
 *   npm run seed:networking            # uses http://localhost:4566
 *   FLOCI_ENDPOINT=… node scripts/seed-networking.mjs
 *
 * Does NOT seed EC2 instances — that's the EC2 branch's surface. The
 * security-group "Used by" panel will render the empty state until those
 * routes ship.
 */

import {
  AuthorizeSecurityGroupIngressCommand,
  CreateDefaultVpcCommand,
  CreateSecurityGroupCommand,
  CreateTagsCommand,
  CreateVpcCommand,
  DescribeSecurityGroupsCommand,
  DescribeVpcsCommand,
  EC2Client,
} from "@aws-sdk/client-ec2";
import process from "node:process";

const ENDPOINT = process.env.FLOCI_ENDPOINT ?? "http://localhost:4566";

const VPC_SEEDS = [
  // Floci provisions vpc-default lazily; force-create it so demos always have
  // a default to attach things to.
  { kind: "default" },
  { kind: "custom", cidr: "10.20.0.0/16", name: "demo-app" },
];

const SG_SEEDS = [
  {
    name: "web-tier",
    description: "HTTP/HTTPS from anywhere",
    vpc: "default",
    inbound: [
      { protocol: "tcp", port: 80, cidr: "0.0.0.0/0", description: "HTTP" },
      { protocol: "tcp", port: 443, cidr: "0.0.0.0/0", description: "HTTPS" },
    ],
  },
  {
    name: "db-tier",
    description: "Postgres from web-tier only",
    vpc: "default",
    inbound: [
      { protocol: "tcp", port: 5432, sourceSgName: "web-tier", description: "Postgres" },
    ],
  },
  {
    name: "empty-baseline",
    description: "Reserved for future rules",
    vpc: "default",
    inbound: [],
  },
  {
    name: "demo-app-private",
    description: "App-private SG inside demo-app",
    vpc: "demo-app",
    inbound: [
      { protocol: "tcp", port: 22, cidr: "10.20.0.0/16", description: "SSH within VPC" },
    ],
  },
];

const ec2 = new EC2Client({
  endpoint: ENDPOINT,
  region: "us-east-1",
  credentials: { accessKeyId: "test", secretAccessKey: "test" },
});

const C = { ok: "\x1b[32m", skip: "\x1b[2m", err: "\x1b[31m", reset: "\x1b[0m" };

async function ensureDefaultVpc() {
  const existing = await ec2.send(new DescribeVpcsCommand({
    Filters: [{ Name: "is-default", Values: ["true"] }],
  }));
  const def = existing.Vpcs?.[0];
  if (def?.VpcId) {
    console.log(`${C.skip}- default VPC ${def.VpcId} (${def.CidrBlock}) exists${C.reset}`);
    return def.VpcId;
  }
  const res = await ec2.send(new CreateDefaultVpcCommand({}));
  const id = res.Vpc?.VpcId ?? "";
  console.log(`${C.ok}+ default VPC ${id} (${res.Vpc?.CidrBlock})${C.reset}`);
  return id;
}

async function ensureCustomVpc(cidr, name) {
  const existing = await ec2.send(new DescribeVpcsCommand({
    Filters: [{ Name: "tag:Name", Values: [name] }],
  }));
  if (existing.Vpcs?.[0]?.VpcId) {
    const v = existing.Vpcs[0];
    console.log(`${C.skip}- VPC ${name} ${v.VpcId} (${v.CidrBlock}) exists${C.reset}`);
    return v.VpcId;
  }
  const res = await ec2.send(new CreateVpcCommand({ CidrBlock: cidr }));
  const id = res.Vpc?.VpcId ?? "";
  await ec2.send(new CreateTagsCommand({
    Resources: [id],
    Tags: [{ Key: "Name", Value: name }],
  }));
  console.log(`${C.ok}+ VPC ${name} ${id} (${cidr})${C.reset}`);
  return id;
}

async function ensureSg({ name, description, vpcId }) {
  const existing = await ec2.send(new DescribeSecurityGroupsCommand({
    Filters: [
      { Name: "group-name", Values: [name] },
      { Name: "vpc-id", Values: [vpcId] },
    ],
  }));
  if (existing.SecurityGroups?.[0]?.GroupId) {
    const g = existing.SecurityGroups[0];
    console.log(`${C.skip}- SG ${name} in ${vpcId} ${g.GroupId} exists${C.reset}`);
    return { id: g.GroupId, existing: g };
  }
  const res = await ec2.send(new CreateSecurityGroupCommand({
    GroupName: name,
    Description: description,
    VpcId: vpcId,
  }));
  console.log(`${C.ok}+ SG ${name} in ${vpcId} ${res.GroupId}${C.reset}`);
  return { id: res.GroupId, existing: null };
}

function hasPermission(perms, want) {
  for (const p of perms ?? []) {
    if (p.IpProtocol !== want.IpProtocol) continue;
    if (p.FromPort !== want.FromPort || p.ToPort !== want.ToPort) continue;
    const wantCidr = want.IpRanges?.[0]?.CidrIp;
    const wantSg = want.UserIdGroupPairs?.[0]?.GroupId;
    if (wantCidr && p.IpRanges?.some((r) => r.CidrIp === wantCidr)) return true;
    if (wantSg && p.UserIdGroupPairs?.some((g) => g.GroupId === wantSg)) return true;
  }
  return false;
}

async function ensureRule(sgId, sgName, sgIndex, rule) {
  const permission = {
    IpProtocol: rule.protocol,
    FromPort: rule.port,
    ToPort: rule.port,
    ...(rule.cidr
      ? {
          IpRanges: [
            {
              CidrIp: rule.cidr,
              ...(rule.description ? { Description: rule.description } : {}),
            },
          ],
        }
      : {
          UserIdGroupPairs: [
            {
              GroupId: sgIndex.get(rule.sourceSgName) ?? "",
              ...(rule.description ? { Description: rule.description } : {}),
            },
          ],
        }),
  };
  // Skip if already present (idempotency)
  const groupDesc = await ec2.send(new DescribeSecurityGroupsCommand({
    GroupIds: [sgId],
  }));
  const perms = groupDesc.SecurityGroups?.[0]?.IpPermissions ?? [];
  if (hasPermission(perms, permission)) {
    console.log(`${C.skip}  · ${sgName} rule ${rule.protocol}/${rule.port} ${rule.cidr ?? rule.sourceSgName} exists${C.reset}`);
    return;
  }
  try {
    await ec2.send(new AuthorizeSecurityGroupIngressCommand({
      GroupId: sgId,
      IpPermissions: [permission],
    }));
    console.log(`${C.ok}  + ${sgName} rule ${rule.protocol}/${rule.port} ${rule.cidr ?? rule.sourceSgName}${C.reset}`);
  } catch (err) {
    console.log(`${C.err}  x ${sgName} rule ${rule.protocol}/${rule.port}: ${err.message}${C.reset}`);
  }
}

async function main() {
  // VPCs
  const vpcIdByKey = new Map();
  for (const seed of VPC_SEEDS) {
    try {
      const id = seed.kind === "default"
        ? await ensureDefaultVpc()
        : await ensureCustomVpc(seed.cidr, seed.name);
      vpcIdByKey.set(seed.kind === "default" ? "default" : seed.name, id);
    } catch (err) {
      console.log(`${C.err}x VPC seed failed: ${err.message}${C.reset}`);
    }
  }

  // Security groups + rules
  const sgIndex = new Map(); // name -> id (within current run)
  for (const seed of SG_SEEDS) {
    const vpcId = vpcIdByKey.get(seed.vpc);
    if (!vpcId) {
      console.log(`${C.err}x SG ${seed.name}: VPC ${seed.vpc} not found${C.reset}`);
      continue;
    }
    try {
      const { id } = await ensureSg({
        name: seed.name,
        description: seed.description,
        vpcId,
      });
      if (id) sgIndex.set(seed.name, id);
      for (const rule of seed.inbound) {
        if (id) await ensureRule(id, seed.name, sgIndex, rule);
      }
    } catch (err) {
      console.log(`${C.err}x SG ${seed.name}: ${err.message}${C.reset}`);
    }
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
