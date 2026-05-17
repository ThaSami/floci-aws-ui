"use client";

import {
  CreateDefaultVpcCommand,
  CreateVpcCommand,
  DeleteVpcCommand,
  DescribeSubnetsCommand,
  DescribeVpcsCommand,
  type Tag,
} from "@aws-sdk/client-ec2";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEc2Client } from "@/lib/aws/ec2";

export interface VpcRow {
  id: string;
  cidr: string;
  state: string;
  isDefault: boolean;
  tenancy: string;
  name?: string;
  tags: Record<string, string>;
  subnetCount: number;
}

const VPCS_KEY = ["ec2", "vpcs"] as const;

function tagsToRecord(tags: Tag[] | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  for (const t of tags ?? []) {
    if (t.Key) out[t.Key] = t.Value ?? "";
  }
  return out;
}

export function useVpcs() {
  const ec2 = useEc2Client();
  return useQuery({
    queryKey: VPCS_KEY,
    queryFn: async ({ signal }): Promise<VpcRow[]> => {
      const list = await ec2.send(new DescribeVpcsCommand({}), { abortSignal: signal });
      const vpcs = list.Vpcs ?? [];
      // Fold subnet counts in via a single DescribeSubnets call (cheaper than
      // one-per-VPC). Floci returns the lot, so we group locally.
      const subnetsRes = await ec2
        .send(new DescribeSubnetsCommand({}), { abortSignal: signal })
        .catch(() => ({ Subnets: [] as { VpcId?: string }[] }));
      const subnetsByVpc = new Map<string, number>();
      for (const s of subnetsRes.Subnets ?? []) {
        if (!s.VpcId) continue;
        subnetsByVpc.set(s.VpcId, (subnetsByVpc.get(s.VpcId) ?? 0) + 1);
      }
      return vpcs.map((v): VpcRow => {
        const tags = tagsToRecord(v.Tags);
        return {
          id: v.VpcId ?? "",
          cidr: v.CidrBlock ?? "",
          state: v.State ?? "",
          isDefault: v.IsDefault === true,
          tenancy: v.InstanceTenancy ?? "default",
          name: tags["Name"] || undefined,
          tags,
          subnetCount: subnetsByVpc.get(v.VpcId ?? "") ?? 0,
        };
      });
    },
    staleTime: 30_000,
  });
}

export function useCreateVpc() {
  const ec2 = useEc2Client();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      cidr,
      tenancy,
      name,
    }: {
      cidr: string;
      tenancy?: "default" | "dedicated";
      name?: string;
    }) => {
      const res = await ec2.send(
        new CreateVpcCommand({
          CidrBlock: cidr,
          InstanceTenancy: tenancy ?? "default",
          ...(name
            ? {
                TagSpecifications: [
                  {
                    ResourceType: "vpc",
                    Tags: [{ Key: "Name", Value: name }],
                  },
                ],
              }
            : {}),
        }),
      );
      return { id: res.Vpc?.VpcId ?? "", cidr };
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: VPCS_KEY });
    },
  });
}

export function useDeleteVpc() {
  const ec2 = useEc2Client();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (vpcId: string) => {
      await ec2.send(new DeleteVpcCommand({ VpcId: vpcId }));
      return vpcId;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: VPCS_KEY });
    },
  });
}

export function useCreateDefaultVpc() {
  const ec2 = useEc2Client();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const res = await ec2.send(new CreateDefaultVpcCommand({}));
      return res.Vpc?.VpcId ?? "";
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: VPCS_KEY });
    },
  });
}
