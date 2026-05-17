"use client";

import {
  CreateSubnetCommand,
  DeleteSubnetCommand,
  DescribeAvailabilityZonesCommand,
  DescribeSubnetsCommand,
  DescribeVpcsCommand,
  ModifySubnetAttributeCommand,
  type Tag,
} from "@aws-sdk/client-ec2";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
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

export function useAvailabilityZones() {
  const ec2 = useEc2Client();
  return useQuery({
    queryKey: ["ec2", "azs"] as const,
    queryFn: async ({ signal }): Promise<string[]> => {
      const res = await ec2.send(
        new DescribeAvailabilityZonesCommand({}),
        { abortSignal: signal },
      );
      const names = (res.AvailabilityZones ?? [])
        .map((z) => z.ZoneName ?? "")
        .filter(Boolean);
      names.sort();
      return names;
    },
    staleTime: 5 * 60_000,
  });
}

export interface CreateSubnetInput {
  vpcId: string;
  cidr: string;
  availabilityZone: string;
  name?: string;
  mapPublicIpOnLaunch?: boolean;
}

export function useCreateSubnet() {
  const ec2 = useEc2Client();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: CreateSubnetInput) => {
      const res = await ec2.send(
        new CreateSubnetCommand({
          VpcId: input.vpcId,
          CidrBlock: input.cidr,
          AvailabilityZone: input.availabilityZone,
          ...(input.name
            ? {
                TagSpecifications: [
                  {
                    ResourceType: "subnet",
                    Tags: [{ Key: "Name", Value: input.name }],
                  },
                ],
              }
            : {}),
        }),
      );
      const subnetId = res.Subnet?.SubnetId ?? "";
      if (subnetId && input.mapPublicIpOnLaunch) {
        // CreateSubnet doesn't accept MapPublicIpOnLaunch directly — flip it
        // immediately after creation, mirroring how the AWS Console handles it.
        await ec2.send(
          new ModifySubnetAttributeCommand({
            SubnetId: subnetId,
            MapPublicIpOnLaunch: { Value: true },
          }),
        );
      }
      return { id: subnetId, vpcId: input.vpcId, cidr: input.cidr };
    },
    onSuccess: ({ vpcId }) => {
      void qc.invalidateQueries({ queryKey: ["ec2", "vpc", vpcId] });
      void qc.invalidateQueries({ queryKey: ["ec2", "vpcs"] });
    },
  });
}

export function useDeleteSubnet() {
  const ec2 = useEc2Client();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      subnetId,
      vpcId,
    }: {
      subnetId: string;
      vpcId: string;
    }) => {
      await ec2.send(new DeleteSubnetCommand({ SubnetId: subnetId }));
      return { subnetId, vpcId };
    },
    onSuccess: ({ vpcId }) => {
      void qc.invalidateQueries({ queryKey: ["ec2", "vpc", vpcId] });
      void qc.invalidateQueries({ queryKey: ["ec2", "vpcs"] });
    },
  });
}

