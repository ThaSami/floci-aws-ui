"use client";

import {
  DescribeSecurityGroupsCommand,
  type IpPermission,
  type SecurityGroup,
  type Tag,
} from "@aws-sdk/client-ec2";
import { useQuery } from "@tanstack/react-query";
import { useEc2Client } from "@/lib/aws/ec2";

export type RuleDirection = "inbound" | "outbound";

export type RuleSource =
  | { kind: "cidr-v4"; value: string }
  | { kind: "cidr-v6"; value: string }
  | { kind: "sg"; groupId: string; userId?: string; description?: string }
  | { kind: "prefix-list"; prefixListId: string };

export interface SgRule {
  /** Stable key for React lists. Composed of direction + permission index + source. */
  key: string;
  direction: RuleDirection;
  /** "-1" means "All traffic". */
  protocol: string;
  fromPort?: number;
  toPort?: number;
  source: RuleSource;
  description?: string;
}

export interface SgDetail {
  id: string;
  name: string;
  description: string;
  vpcId: string;
  ownerId: string;
  inbound: SgRule[];
  outbound: SgRule[];
  tags: Record<string, string>;
}

function tagsToRecord(tags: Tag[] | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  for (const t of tags ?? []) {
    if (t.Key) out[t.Key] = t.Value ?? "";
  }
  return out;
}

function flattenPermissions(
  perms: IpPermission[] | undefined,
  direction: RuleDirection,
): SgRule[] {
  const out: SgRule[] = [];
  perms?.forEach((p, pi) => {
    const protocol = (p.IpProtocol ?? "-1").toLowerCase();
    const fromPort = p.FromPort ?? undefined;
    const toPort = p.ToPort ?? undefined;
    // Each permission can have multiple sources — split into one rule per
    // source so the table renders cleanly.
    p.IpRanges?.forEach((r, i) => {
      out.push({
        key: `${direction}:${pi}:cidr4:${i}:${r.CidrIp}`,
        direction,
        protocol,
        fromPort,
        toPort,
        source: { kind: "cidr-v4", value: r.CidrIp ?? "" },
        description: r.Description,
      });
    });
    p.Ipv6Ranges?.forEach((r, i) => {
      out.push({
        key: `${direction}:${pi}:cidr6:${i}:${r.CidrIpv6}`,
        direction,
        protocol,
        fromPort,
        toPort,
        source: { kind: "cidr-v6", value: r.CidrIpv6 ?? "" },
        description: r.Description,
      });
    });
    p.UserIdGroupPairs?.forEach((g, i) => {
      out.push({
        key: `${direction}:${pi}:sg:${i}:${g.GroupId}`,
        direction,
        protocol,
        fromPort,
        toPort,
        source: {
          kind: "sg",
          groupId: g.GroupId ?? "",
          userId: g.UserId,
          description: g.Description,
        },
        description: g.Description,
      });
    });
    p.PrefixListIds?.forEach((pl, i) => {
      out.push({
        key: `${direction}:${pi}:pl:${i}:${pl.PrefixListId}`,
        direction,
        protocol,
        fromPort,
        toPort,
        source: { kind: "prefix-list", prefixListId: pl.PrefixListId ?? "" },
        description: pl.Description,
      });
    });
  });
  return out;
}

function toSgDetail(g: SecurityGroup): SgDetail {
  return {
    id: g.GroupId ?? "",
    name: g.GroupName ?? "",
    description: g.Description ?? "",
    vpcId: g.VpcId ?? "",
    ownerId: g.OwnerId ?? "",
    inbound: flattenPermissions(g.IpPermissions, "inbound"),
    outbound: flattenPermissions(g.IpPermissionsEgress, "outbound"),
    tags: tagsToRecord(g.Tags),
  };
}

export function useSecurityGroupDetail(sgId: string) {
  const ec2 = useEc2Client();
  return useQuery({
    queryKey: ["ec2", "sg", sgId] as const,
    enabled: !!sgId,
    queryFn: async ({ signal }): Promise<SgDetail | null> => {
      const res = await ec2.send(
        new DescribeSecurityGroupsCommand({ GroupIds: [sgId] }),
        { abortSignal: signal },
      );
      const g = res.SecurityGroups?.[0];
      if (!g) return null;
      return toSgDetail(g);
    },
    staleTime: 30_000,
  });
}

/** Format port range for display, including special cases. */
export function formatPortRange(rule: Pick<SgRule, "protocol" | "fromPort" | "toPort">): string {
  if (rule.protocol === "-1") return "All";
  if (rule.protocol === "icmp" || rule.protocol === "icmpv6") {
    if (rule.fromPort === -1 || rule.fromPort === undefined) return "All";
    return rule.toPort !== undefined && rule.toPort !== rule.fromPort
      ? `${rule.fromPort}-${rule.toPort}`
      : `${rule.fromPort}`;
  }
  if (rule.fromPort === undefined && rule.toPort === undefined) return "All";
  if (rule.fromPort === rule.toPort) return `${rule.fromPort}`;
  return `${rule.fromPort ?? ""}-${rule.toPort ?? ""}`;
}

/** Friendly protocol label for the pill. */
export function formatProtocol(p: string): { label: string; key: "tcp" | "udp" | "icmp" | "icmpv6" | "all" | "other" } {
  if (p === "-1" || p === "all") return { label: "All", key: "all" };
  const lower = p.toLowerCase();
  if (lower === "tcp" || lower === "6") return { label: "TCP", key: "tcp" };
  if (lower === "udp" || lower === "17") return { label: "UDP", key: "udp" };
  if (lower === "icmp" || lower === "1") return { label: "ICMP", key: "icmp" };
  if (lower === "icmpv6" || lower === "58") return { label: "ICMPv6", key: "icmpv6" };
  return { label: p.toUpperCase(), key: "other" };
}
