"use client";

import {
  CreateRouteTableCommand,
  DeleteRouteTableCommand,
  DescribeRouteTablesCommand,
  type Tag,
  type Route,
  type RouteTable,
} from "@aws-sdk/client-ec2";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEc2Client } from "@/lib/aws/ec2";
import { toastError } from "@/lib/errors";

export interface RtRow {
  id: string;
  name?: string;
  vpcId: string;
  isMain: boolean;
  routeCount: number;
  associationCount: number;
  tags: Record<string, string>;
}

const RTS_KEY = ["ec2", "route-tables"] as const;

function tagsToRecord(tags: Tag[] | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  for (const t of tags ?? []) {
    if (t.Key) out[t.Key] = t.Value ?? "";
  }
  return out;
}

export function useRouteTables(vpcId?: string) {
  const ec2 = useEc2Client();
  return useQuery({
    queryKey: vpcId ? (["ec2", "route-tables", "vpc", vpcId] as const) : RTS_KEY,
    queryFn: async ({ signal }): Promise<RtRow[]> => {
      const res = await ec2.send(
        new DescribeRouteTablesCommand(
          vpcId ? { Filters: [{ Name: "vpc-id", Values: [vpcId] }] } : {},
        ),
        { abortSignal: signal },
      );
      return (res.RouteTables ?? []).map((rt): RtRow => {
        const tags = tagsToRecord(rt.Tags);
        const mainAssoc = rt.Associations?.find((a) => a.Main === true);
        return {
          id: rt.RouteTableId ?? "",
          name: tags["Name"] || undefined,
          vpcId: rt.VpcId ?? "",
          isMain: mainAssoc != null,
          routeCount: rt.Routes?.length ?? 0,
          associationCount:
            rt.Associations?.filter((a) => a.Main !== true).length ?? 0,
          tags,
        };
      });
    },
    staleTime: 30_000,
  });
}

export function useCreateRouteTable() {
  const ec2 = useEc2Client();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      vpcId,
      name,
    }: {
      vpcId: string;
      name?: string;
    }) => {
      const res = await ec2.send(
        new CreateRouteTableCommand({
          VpcId: vpcId,
          ...(name
            ? {
                TagSpecifications: [
                  {
                    ResourceType: "route-table",
                    Tags: [{ Key: "Name", Value: name }],
                  },
                ],
              }
            : {}),
        }),
      );
      return { id: res.RouteTable?.RouteTableId ?? "" };
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: RTS_KEY });
    },
    onError: (err) => toastError(err),
  });
}

export function useDeleteRouteTable() {
  const ec2 = useEc2Client();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await ec2.send(new DeleteRouteTableCommand({ RouteTableId: id }));
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: RTS_KEY });
    },
    onError: (err) => toastError(err),
  });
}
