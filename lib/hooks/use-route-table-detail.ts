"use client";

import {
  DescribeRouteTablesCommand,
  type Tag,
} from "@aws-sdk/client-ec2";
import { useQuery } from "@tanstack/react-query";
import { useEc2Client } from "@/lib/aws/ec2";

export interface RtRoute {
  destinationCidr: string;
  destinationIpv6Cidr?: string;
  targetKind: string; // "igw" | "instance" | "eni" | "local" | "nat" | "pcx" | "vgw" | "eigw" | "tgw" | "unknown"
  targetId: string;
  state: string;
  origin: string; // "CreateRoute" | "CreateRouteTable"
}

export interface RtAssociation {
  id: string;
  subnetId: string;
  subnetCidr?: string;
  subnetAz?: string;
  isMain: boolean;
}

export interface RtDetail {
  id: string;
  name?: string;
  vpcId: string;
  isMain: boolean;
  routes: RtRoute[];
  associations: RtAssociation[];
  tags: Record<string, string>;
}

function tagsToRecord(tags: Tag[] | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  for (const t of tags ?? []) {
    if (t.Key) out[t.Key] = t.Value ?? "";
  }
  return out;
}

function classifyTarget(route: { GatewayId?: string; InstanceId?: string; NetworkInterfaceId?: string; NatGatewayId?: string; VpcPeeringConnectionId?: string; TransitGatewayId?: string; EgressOnlyInternetGatewayId?: string }): { kind: string; id: string } {
  if (route.GatewayId) {
    if (route.GatewayId === "local") return { kind: "local", id: "local" };
    if (route.GatewayId.startsWith("igw-")) return { kind: "igw", id: route.GatewayId };
    if (route.GatewayId.startsWith("vgw-")) return { kind: "vgw", id: route.GatewayId };
    return { kind: "unknown", id: route.GatewayId };
  }
  if (route.InstanceId) return { kind: "instance", id: route.InstanceId };
  if (route.NetworkInterfaceId) return { kind: "eni", id: route.NetworkInterfaceId };
  if (route.NatGatewayId) return { kind: "nat", id: route.NatGatewayId };
  if (route.VpcPeeringConnectionId) return { kind: "pcx", id: route.VpcPeeringConnectionId };
  if (route.TransitGatewayId) return { kind: "tgw", id: route.TransitGatewayId };
  if (route.EgressOnlyInternetGatewayId) return { kind: "eigw", id: route.EgressOnlyInternetGatewayId };
  return { kind: "unknown", id: "—" };
}

export function useRouteTableDetail(rtId: string) {
  const ec2 = useEc2Client();
  return useQuery({
    queryKey: ["ec2", "route-table", rtId] as const,
    enabled: !!rtId,
    queryFn: async ({ signal }): Promise<RtDetail | null> => {
      const res = await ec2.send(
        new DescribeRouteTablesCommand({ RouteTableIds: [rtId] }),
        { abortSignal: signal },
      );
      const rt = res.RouteTables?.[0];
      if (!rt) return null;
      const tags = tagsToRecord(rt.Tags);
      const mainAssoc = rt.Associations?.find((a) => a.Main === true);
      return {
        id: rt.RouteTableId ?? "",
        name: tags["Name"] || undefined,
        vpcId: rt.VpcId ?? "",
        isMain: mainAssoc != null,
        routes: (rt.Routes ?? []).map((r): RtRoute => {
          const { kind, id } = classifyTarget(r);
          return {
            destinationCidr: r.DestinationCidrBlock ?? "",
            destinationIpv6Cidr: r.DestinationIpv6CidrBlock ?? undefined,
            targetKind: kind,
            targetId: id,
            state: r.State ?? "",
            origin: r.Origin ?? "CreateRoute",
          };
        }),
        associations: (rt.Associations ?? []).map((a): RtAssociation => ({
          id: a.RouteTableAssociationId ?? "",
          subnetId: a.SubnetId ?? "",
          isMain: a.Main === true,
        })),
        tags,
      };
    },
    staleTime: 30_000,
  });
}
