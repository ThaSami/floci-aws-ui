"use client";

import {
  DescribeSubnetsCommand,
  DescribeVpcsCommand,
  type Tag,
} from "@aws-sdk/client-ec2";
import { useQuery } from "@tanstack/react-query";
import { useEc2Client } from "@/lib/aws/ec2";

export interface VpcDetail {
  id: string;
  cidr: string;
  state: string;
  isDefault: boolean;
  tenancy: string;
  dhcpOptionsId?: string;
  name?: string;
  tags: Record<string, string>;
  subnets: SubnetRow[];
}

export interface SubnetRow {
  id: string;
  cidr: string;
  availabilityZone: string;
  state: string;
  availableIpCount: number;
  mapPublicIpOnLaunch: boolean;
  name?: string;
}

function tagsToRecord(tags: Tag[] | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  for (const t of tags ?? []) {
    if (t.Key) out[t.Key] = t.Value ?? "";
  }
  return out;
}

export function useVpcDetail(vpcId: string) {
  const ec2 = useEc2Client();
  return useQuery({
    queryKey: ["ec2", "vpc", vpcId] as const,
    enabled: !!vpcId,
    queryFn: async ({ signal }): Promise<VpcDetail | null> => {
      const list = await ec2.send(
        new DescribeVpcsCommand({ VpcIds: [vpcId] }),
        { abortSignal: signal },
      );
      const v = list.Vpcs?.[0];
      if (!v) return null;
      const subnetsRes = await ec2.send(
        new DescribeSubnetsCommand({
          Filters: [{ Name: "vpc-id", Values: [vpcId] }],
        }),
        { abortSignal: signal },
      );
      const tags = tagsToRecord(v.Tags);
      const subnets: SubnetRow[] = (subnetsRes.Subnets ?? []).map((s) => {
        const sTags = tagsToRecord(s.Tags);
        return {
          id: s.SubnetId ?? "",
          cidr: s.CidrBlock ?? "",
          availabilityZone: s.AvailabilityZone ?? "",
          state: s.State ?? "",
          availableIpCount: s.AvailableIpAddressCount ?? 0,
          mapPublicIpOnLaunch: s.MapPublicIpOnLaunch === true,
          name: sTags["Name"] || undefined,
        };
      });
      subnets.sort((a, b) => a.availabilityZone.localeCompare(b.availabilityZone));
      return {
        id: v.VpcId ?? "",
        cidr: v.CidrBlock ?? "",
        state: v.State ?? "",
        isDefault: v.IsDefault === true,
        tenancy: v.InstanceTenancy ?? "default",
        dhcpOptionsId: v.DhcpOptionsId,
        name: tags["Name"] || undefined,
        tags,
        subnets,
      };
    },
    staleTime: 30_000,
  });
}
