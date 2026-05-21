"use client";

import {
  DescribeNetworkInterfacesCommand,
  type Tag,
} from "@aws-sdk/client-ec2";
import { useQuery } from "@tanstack/react-query";
import { useEc2Client } from "@/lib/aws/ec2";

export interface EniRow {
  id: string;
  vpcId?: string;
  subnetId?: string;
  az?: string;
  description?: string;
  status: string;
  name?: string;
}

function tagsToRecord(tags: Tag[] | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  for (const t of tags ?? []) {
    if (t.Key) out[t.Key] = t.Value ?? "";
  }
  return out;
}

export function useNetworkInterfaces(vpcId?: string) {
  const ec2 = useEc2Client();
  return useQuery({
    queryKey: vpcId
      ? (["ec2", "network-interfaces", "vpc", vpcId] as const)
      : (["ec2", "network-interfaces"] as const),
    queryFn: async ({ signal }): Promise<EniRow[]> => {
      const res = await ec2.send(
        new DescribeNetworkInterfacesCommand(
          vpcId
            ? { Filters: [{ Name: "vpc-id", Values: [vpcId] }] }
            : {},
        ),
        { abortSignal: signal },
      );
      return (res.NetworkInterfaces ?? []).map((eni): EniRow => {
        const tags = tagsToRecord(eni.TagSet);
        return {
          id: eni.NetworkInterfaceId ?? "",
          vpcId: eni.VpcId ?? undefined,
          subnetId: eni.SubnetId ?? undefined,
          az: eni.AvailabilityZone ?? undefined,
          description: eni.Description ?? undefined,
          status: eni.Status ?? "",
          name: tags["Name"] || undefined,
        };
      });
    },
    staleTime: 30_000,
  });
}
