"use client";

import {
  CreateRouteCommand,
  DeleteRouteCommand,
  AssociateRouteTableCommand,
  DisassociateRouteTableCommand,
  CreateRouteCommandInput,
} from "@aws-sdk/client-ec2";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useEc2Client } from "@/lib/aws/ec2";
import { toastError } from "@/lib/errors";

const RT_KEY_PREFIX = "ec2" as const;

export function useCreateRoute() {
  const ec2 = useEc2Client();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      routeTableId,
      destinationCidr,
      targetKind,
      targetId,
    }: {
      routeTableId: string;
      destinationCidr: string;
      targetKind: "igw" | "instance" | "eni";
      targetId: string;
    }) => {
      const params: CreateRouteCommandInput = {
        RouteTableId: routeTableId,
        DestinationCidrBlock: destinationCidr,
      };
      if (targetKind === "igw") params.GatewayId = targetId;
      else if (targetKind === "instance") params.InstanceId = targetId;
      else if (targetKind === "eni") params.NetworkInterfaceId = targetId;

      await ec2.send(new CreateRouteCommand(params));
    },
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: [RT_KEY_PREFIX, "route-table", vars.routeTableId] });
      qc.invalidateQueries({ queryKey: [RT_KEY_PREFIX, "route-tables"] });
    },
    onError: (err) => toastError(err),
  });
}

export function useDeleteRoute() {
  const ec2 = useEc2Client();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      routeTableId,
      destinationCidr,
    }: {
      routeTableId: string;
      destinationCidr: string;
    }) => {
      await ec2.send(
        new DeleteRouteCommand({
          RouteTableId: routeTableId,
          DestinationCidrBlock: destinationCidr,
        }),
      );
    },
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: [RT_KEY_PREFIX, "route-table", vars.routeTableId] });
      qc.invalidateQueries({ queryKey: [RT_KEY_PREFIX, "route-tables"] });
    },
    onError: (err) => toastError(err),
  });
}

export function useAssociateRouteTable() {
  const ec2 = useEc2Client();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      routeTableId,
      subnetId,
    }: {
      routeTableId: string;
      subnetId: string;
    }) => {
      await ec2.send(
        new AssociateRouteTableCommand({
          RouteTableId: routeTableId,
          SubnetId: subnetId,
        }),
      );
    },
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: [RT_KEY_PREFIX, "route-table", vars.routeTableId] });
      qc.invalidateQueries({ queryKey: [RT_KEY_PREFIX, "route-tables"] });
      qc.invalidateQueries({ queryKey: [RT_KEY_PREFIX, "vpc"] });
    },
    onError: (err) => toastError(err),
  });
}

export function useDisassociateRouteTable() {
  const ec2 = useEc2Client();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ associationId }: { associationId: string }) => {
      await ec2.send(
        new DisassociateRouteTableCommand({ AssociationId: associationId }),
      );
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: [RT_KEY_PREFIX, "route-table"] });
      qc.invalidateQueries({ queryKey: [RT_KEY_PREFIX, "route-tables"] });
      qc.invalidateQueries({ queryKey: [RT_KEY_PREFIX, "vpc"] });
    },
    onError: (err) => toastError(err),
  });
}
