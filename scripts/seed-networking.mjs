#!/usr/bin/env node
/**
 * Seeds VPCs + subnets + security groups + IGWs + route tables so the
 * Networking surface has a tasteful, end-to-end "make a subnet public"
 * demo to render in dev. Idempotent — all resources are matched by Name
 * tag (or by membership in the parent VPC) so re-running is safe.
 *
 *   npm run seed:networking            # uses http://localhost:4566
 *   FLOCI_ENDPOINT=… node scripts/seed-networking.mjs
 *
 * The "demo-app" VPC ends up with the full public-subnet recipe wired:
 *   demo-app VPC (10.20.0.0/16)
 *     ├─ demo-app-public subnet (10.20.1.0/24, us-east-1a)
 *     ├─ demo-app-igw  ← attached
 *     └─ demo-app-rt   ← associated to demo-app-public
 *          └─ 0.0.0.0/0 → demo-app-igw
 *
 * Does NOT seed EC2 instances — that's the EC2 branch's surface
 * (scripts/seed-ec2.mjs).
 */

import {
  AssociateRouteTableCommand,
  AttachInternetGatewayCommand,
  AuthorizeSecurityGroupIngressCommand,
  CreateDefaultVpcCommand,
  CreateInternetGatewayCommand,
  CreateRouteCommand,
  CreateRouteTableCommand,
  CreateSecurityGroupCommand,
  CreateSubnetCommand,
  CreateTagsCommand,
  CreateVpcCommand,
  DescribeInternetGatewaysCommand,
  DescribeRouteTablesCommand,
  DescribeSecurityGroupsCommand,
  DescribeSubnetsCommand,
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

// --- Networking: subnets + IGWs + route tables --------------------------------
// All idempotent. Match by Name tag inside the parent VPC where applicable.

async function ensureSubnet({ vpcId, cidr, az, name }) {
  const existing = await ec2.send(new DescribeSubnetsCommand({
    Filters: [
      { Name: "vpc-id", Values: [vpcId] },
      { Name: "tag:Name", Values: [name] },
    ],
  }));
  if (existing.Subnets?.[0]?.SubnetId) {
    const s = existing.Subnets[0];
    console.log(`${C.skip}- subnet ${name} ${s.SubnetId} (${s.CidrBlock}) exists${C.reset}`);
    return s.SubnetId;
  }
  const res = await ec2.send(new CreateSubnetCommand({
    VpcId: vpcId,
    CidrBlock: cidr,
    AvailabilityZone: az,
  }));
  const id = res.Subnet?.SubnetId ?? "";
  if (id) {
    await ec2.send(new CreateTagsCommand({
      Resources: [id],
      Tags: [{ Key: "Name", Value: name }],
    }));
  }
  console.log(`${C.ok}+ subnet ${name} ${id} (${cidr}, ${az})${C.reset}`);
  return id;
}

async function ensureIgwAttachedTo({ vpcId, name }) {
  // First: is there already an IGW attached to this VPC?
  const attached = await ec2.send(new DescribeInternetGatewaysCommand({
    Filters: [{ Name: "attachment.vpc-id", Values: [vpcId] }],
  }));
  if (attached.InternetGateways?.[0]?.InternetGatewayId) {
    const g = attached.InternetGateways[0];
    console.log(`${C.skip}- IGW ${name} ${g.InternetGatewayId} already attached to ${vpcId}${C.reset}`);
    return g.InternetGatewayId;
  }
  // Second: an IGW with this Name tag may exist but be detached.
  const byTag = await ec2.send(new DescribeInternetGatewaysCommand({
    Filters: [{ Name: "tag:Name", Values: [name] }],
  }));
  let id = byTag.InternetGateways?.[0]?.InternetGatewayId;
  if (!id) {
    const res = await ec2.send(new CreateInternetGatewayCommand({}));
    id = res.InternetGateway?.InternetGatewayId ?? "";
    if (id) {
      await ec2.send(new CreateTagsCommand({
        Resources: [id],
        Tags: [{ Key: "Name", Value: name }],
      }));
    }
    console.log(`${C.ok}+ IGW ${name} ${id}${C.reset}`);
  } else {
    console.log(`${C.skip}- IGW ${name} ${id} exists, attaching${C.reset}`);
  }
  await ec2.send(new AttachInternetGatewayCommand({
    InternetGatewayId: id,
    VpcId: vpcId,
  }));
  console.log(`${C.ok}  + attached ${id} to ${vpcId}${C.reset}`);
  return id;
}

async function ensureRouteTable({ vpcId, name }) {
  // Match by Name tag inside the parent VPC (so we don't grab the Main RT).
  const existing = await ec2.send(new DescribeRouteTablesCommand({
    Filters: [
      { Name: "vpc-id", Values: [vpcId] },
      { Name: "tag:Name", Values: [name] },
    ],
  }));
  if (existing.RouteTables?.[0]?.RouteTableId) {
    const rt = existing.RouteTables[0];
    console.log(`${C.skip}- RT ${name} ${rt.RouteTableId} in ${vpcId} exists${C.reset}`);
    return { id: rt.RouteTableId, routes: rt.Routes ?? [], associations: rt.Associations ?? [] };
  }
  const res = await ec2.send(new CreateRouteTableCommand({ VpcId: vpcId }));
  const id = res.RouteTable?.RouteTableId ?? "";
  if (id) {
    await ec2.send(new CreateTagsCommand({
      Resources: [id],
      Tags: [{ Key: "Name", Value: name }],
    }));
  }
  console.log(`${C.ok}+ RT ${name} ${id} in ${vpcId}${C.reset}`);
  return { id, routes: [], associations: [] };
}

async function ensureRoute({ rtId, rtName, destCidr, gatewayId, existingRoutes }) {
  if (existingRoutes.some((r) => r.DestinationCidrBlock === destCidr)) {
    console.log(`${C.skip}  · RT ${rtName} route ${destCidr} exists${C.reset}`);
    return;
  }
  try {
    await ec2.send(new CreateRouteCommand({
      RouteTableId: rtId,
      DestinationCidrBlock: destCidr,
      GatewayId: gatewayId,
    }));
    console.log(`${C.ok}  + RT ${rtName} route ${destCidr} → ${gatewayId}${C.reset}`);
  } catch (err) {
    console.log(`${C.err}  x RT ${rtName} route ${destCidr}: ${err.message}${C.reset}`);
  }
}

async function ensureAssociation({ rtId, rtName, subnetId, existingAssociations }) {
  if (existingAssociations.some((a) => a.SubnetId === subnetId)) {
    console.log(`${C.skip}  · RT ${rtName} already associated to subnet ${subnetId}${C.reset}`);
    return;
  }
  try {
    await ec2.send(new AssociateRouteTableCommand({
      RouteTableId: rtId,
      SubnetId: subnetId,
    }));
    console.log(`${C.ok}  + RT ${rtName} associated to subnet ${subnetId}${C.reset}`);
  } catch (err) {
    console.log(`${C.err}  x RT ${rtName} associate: ${err.message}${C.reset}`);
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

  // "Make a subnet public" recipe inside the demo-app VPC.
  const demoVpcId = vpcIdByKey.get("demo-app");
  if (demoVpcId) {
    try {
      const subnetId = await ensureSubnet({
        vpcId: demoVpcId,
        cidr: "10.20.1.0/24",
        az: "us-east-1a",
        name: "demo-app-public",
      });
      const igwId = await ensureIgwAttachedTo({
        vpcId: demoVpcId,
        name: "demo-app-igw",
      });
      const { id: rtId, routes, associations } = await ensureRouteTable({
        vpcId: demoVpcId,
        name: "demo-app-rt",
      });
      if (rtId && igwId) {
        await ensureRoute({
          rtId,
          rtName: "demo-app-rt",
          destCidr: "0.0.0.0/0",
          gatewayId: igwId,
          existingRoutes: routes,
        });
      }
      if (rtId && subnetId) {
        await ensureAssociation({
          rtId,
          rtName: "demo-app-rt",
          subnetId,
          existingAssociations: associations,
        });
      }
    } catch (err) {
      console.log(`${C.err}x networking recipe failed: ${err.message}${C.reset}`);
    }
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
