"use client";

import {
  AttachInternetGatewayCommand,
  CreateInternetGatewayCommand,
  DeleteInternetGatewayCommand,
  DescribeInternetGatewaysCommand,
  DetachInternetGatewayCommand,
  type Tag,
} from "@aws-sdk/client-ec2";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEc2Client } from "@/lib/aws/ec2";
import { toastError } from "@/lib/errors";

export interface IgwRow {
  id: string;
  name?: string;
  state: string;
  attachedVpcId?: string;
  attachmentState?: string;
  isDefault: boolean;
  tags: Record<string, string>;
}

const IGWS_KEY = ["ec2", "internet-gateways"] as const;

function tagsToRecord(tags: Tag[] | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  for (const t of tags ?? []) {
    if (t.Key) out[t.Key] = t.Value ?? "";
  }
  return out;
}

export function useInternetGateways(vpcId?: string) {
  const ec2 = useEc2Client();
  return useQuery({
    queryKey: vpcId ? (["ec2", "internet-gateways", "vpc", vpcId] as const) : IGWS_KEY,
    queryFn: async ({ signal }): Promise<IgwRow[]> => {
      const res = await ec2.send(
        new DescribeInternetGatewaysCommand(
          vpcId ? { Filters: [{ Name: "attachment.vpc-id", Values: [vpcId] }] } : {},
        ),
        { abortSignal: signal },
      );
      return (res.InternetGateways ?? []).map((igw): IgwRow => {
        const tags = tagsToRecord(igw.Tags);
        const att = igw.Attachments?.[0];
        return {
          id: igw.InternetGatewayId ?? "",
          name: tags["Name"] || undefined,
          state: att?.State ?? "detached",
          attachedVpcId: att?.VpcId ?? undefined,
          attachmentState: att?.State ?? undefined,
          isDefault: igw.InternetGatewayId === "igw-default",
          tags,
        };
      });
    },
    staleTime: 30_000,
  });
}

export function useCreateInternetGateway() {
  const ec2 = useEc2Client();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ name }: { name?: string }) => {
      const res = await ec2.send(
        new CreateInternetGatewayCommand({
          ...(name
            ? {
                TagSpecifications: [
                  {
                    ResourceType: "internet-gateway",
                    Tags: [{ Key: "Name", Value: name }],
                  },
                ],
              }
            : {}),
        }),
      );
      return { id: res.InternetGateway?.InternetGatewayId ?? "" };
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: IGWS_KEY });
    },
    onError: (err) => toastError(err),
  });
}

export function useDeleteInternetGateway() {
  const ec2 = useEc2Client();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await ec2.send(new DeleteInternetGatewayCommand({ InternetGatewayId: id }));
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: IGWS_KEY });
    },
    onError: (err) => toastError(err),
  });
}

export function useAttachInternetGateway() {
  const ec2 = useEc2Client();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ igwId, vpcId }: { igwId: string; vpcId: string }) => {
      await ec2.send(
        new AttachInternetGatewayCommand({
          InternetGatewayId: igwId,
          VpcId: vpcId,
        }),
      );
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: IGWS_KEY });
      qc.invalidateQueries({ queryKey: ["ec2", "vpcs"] });
    },
    onError: (err) => toastError(err),
  });
}

export function useDetachInternetGateway() {
  const ec2 = useEc2Client();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ igwId, vpcId }: { igwId: string; vpcId: string }) => {
      await ec2.send(
        new DetachInternetGatewayCommand({
          InternetGatewayId: igwId,
          VpcId: vpcId,
        }),
      );
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: IGWS_KEY });
      qc.invalidateQueries({ queryKey: ["ec2", "vpcs"] });
    },
    onError: (err) => toastError(err),
  });
}
