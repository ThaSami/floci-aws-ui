"use client";

import {
  DescribeInternetGatewaysCommand,
  type Tag,
} from "@aws-sdk/client-ec2";
import { useQuery } from "@tanstack/react-query";
import { useEc2Client } from "@/lib/aws/ec2";

export interface IgwDetail {
  id: string;
  name?: string;
  isDefault: boolean;
  attachments: { vpcId: string; state: string }[];
  tags: Record<string, string>;
}

function tagsToRecord(tags: Tag[] | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  for (const t of tags ?? []) {
    if (t.Key) out[t.Key] = t.Value ?? "";
  }
  return out;
}

export function useInternetGatewayDetail(igwId: string) {
  const ec2 = useEc2Client();
  return useQuery({
    queryKey: ["ec2", "internet-gateway", igwId] as const,
    enabled: !!igwId,
    queryFn: async ({ signal }): Promise<IgwDetail | null> => {
      const res = await ec2.send(
        new DescribeInternetGatewaysCommand({ InternetGatewayIds: [igwId] }),
        { abortSignal: signal },
      );
      const igw = res.InternetGateways?.[0];
      if (!igw) return null;
      const tags = tagsToRecord(igw.Tags);
      return {
        id: igw.InternetGatewayId ?? "",
        name: tags["Name"] || undefined,
        isDefault: igw.InternetGatewayId === "igw-default",
        attachments: (igw.Attachments ?? []).map((a) => ({
          vpcId: a.VpcId ?? "",
          state: a.State ?? "detached",
        })),
        tags,
      };
    },
    staleTime: 30_000,
  });
}
