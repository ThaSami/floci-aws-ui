"use client";

import {
  CreateSecurityGroupCommand,
  DeleteSecurityGroupCommand,
  DescribeSecurityGroupsCommand,
  type Tag,
} from "@aws-sdk/client-ec2";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEc2Client } from "@/lib/aws/ec2";

export interface SgRow {
  id: string;
  name: string;
  description: string;
  vpcId: string;
  inboundCount: number;
  outboundCount: number;
  tags: Record<string, string>;
}

const SGS_KEY = ["ec2", "sgs"] as const;

function tagsToRecord(tags: Tag[] | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  for (const t of tags ?? []) {
    if (t.Key) out[t.Key] = t.Value ?? "";
  }
  return out;
}

function permCount(perms: { IpRanges?: unknown[]; Ipv6Ranges?: unknown[]; UserIdGroupPairs?: unknown[]; PrefixListIds?: unknown[] }[] | undefined): number {
  let n = 0;
  for (const p of perms ?? []) {
    n +=
      (p.IpRanges?.length ?? 0) +
      (p.Ipv6Ranges?.length ?? 0) +
      (p.UserIdGroupPairs?.length ?? 0) +
      (p.PrefixListIds?.length ?? 0);
  }
  return n;
}

export function useSecurityGroups() {
  const ec2 = useEc2Client();
  return useQuery({
    queryKey: SGS_KEY,
    queryFn: async ({ signal }): Promise<SgRow[]> => {
      const res = await ec2.send(new DescribeSecurityGroupsCommand({}), {
        abortSignal: signal,
      });
      return (res.SecurityGroups ?? []).map((g): SgRow => ({
        id: g.GroupId ?? "",
        name: g.GroupName ?? "",
        description: g.Description ?? "",
        vpcId: g.VpcId ?? "",
        inboundCount: permCount(g.IpPermissions),
        outboundCount: permCount(g.IpPermissionsEgress),
        tags: tagsToRecord(g.Tags),
      }));
    },
    staleTime: 30_000,
  });
}

export function useCreateSecurityGroup() {
  const ec2 = useEc2Client();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      name,
      description,
      vpcId,
    }: {
      name: string;
      description: string;
      vpcId: string;
    }) => {
      const res = await ec2.send(
        new CreateSecurityGroupCommand({
          GroupName: name,
          Description: description,
          VpcId: vpcId,
        }),
      );
      return { id: res.GroupId ?? "", name };
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: SGS_KEY });
    },
  });
}

export function useDeleteSecurityGroup() {
  const ec2 = useEc2Client();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (groupId: string) => {
      await ec2.send(new DeleteSecurityGroupCommand({ GroupId: groupId }));
      return groupId;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: SGS_KEY });
    },
  });
}
