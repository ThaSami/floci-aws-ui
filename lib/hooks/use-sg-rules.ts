"use client";

import {
  AuthorizeSecurityGroupEgressCommand,
  AuthorizeSecurityGroupIngressCommand,
  type IpPermission,
  RevokeSecurityGroupEgressCommand,
  RevokeSecurityGroupIngressCommand,
} from "@aws-sdk/client-ec2";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useEc2Client } from "@/lib/aws/ec2";
import type { RuleDirection, SgRule } from "@/lib/hooks/use-security-group-detail";

export interface AuthorizeInput {
  groupId: string;
  direction: RuleDirection;
  permission: IpPermission;
}

export function useAuthorizeRule() {
  const ec2 = useEc2Client();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ groupId, direction, permission }: AuthorizeInput) => {
      const input = { GroupId: groupId, IpPermissions: [permission] };
      if (direction === "inbound") {
        await ec2.send(new AuthorizeSecurityGroupIngressCommand(input));
      } else {
        await ec2.send(new AuthorizeSecurityGroupEgressCommand(input));
      }
      return { groupId, direction };
    },
    onSuccess: ({ groupId }) => {
      void qc.invalidateQueries({ queryKey: ["ec2", "sg", groupId] });
      void qc.invalidateQueries({ queryKey: ["ec2", "sgs"] });
    },
  });
}

/** Build a single-source IpPermission matching a previously-listed SgRule, so
 * Revoke* removes exactly that rule even when other rules share the
 * permission's protocol/port window. */
export function permissionForRule(rule: SgRule): IpPermission {
  const base: IpPermission = {
    IpProtocol: rule.protocol,
    ...(rule.protocol !== "-1"
      ? {
          FromPort: rule.fromPort,
          ToPort: rule.toPort,
        }
      : {}),
  };
  switch (rule.source.kind) {
    case "cidr-v4":
      return {
        ...base,
        IpRanges: [
          { CidrIp: rule.source.value, ...(rule.description ? { Description: rule.description } : {}) },
        ],
      };
    case "cidr-v6":
      return {
        ...base,
        Ipv6Ranges: [
          { CidrIpv6: rule.source.value, ...(rule.description ? { Description: rule.description } : {}) },
        ],
      };
    case "sg":
      return {
        ...base,
        UserIdGroupPairs: [
          {
            GroupId: rule.source.groupId,
            ...(rule.source.userId ? { UserId: rule.source.userId } : {}),
            ...(rule.description ? { Description: rule.description } : {}),
          },
        ],
      };
    case "prefix-list":
      return {
        ...base,
        PrefixListIds: [{ PrefixListId: rule.source.prefixListId }],
      };
  }
}

export function useRevokeRule() {
  const ec2 = useEc2Client();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      groupId,
      rule,
    }: {
      groupId: string;
      rule: SgRule;
    }) => {
      const input = {
        GroupId: groupId,
        IpPermissions: [permissionForRule(rule)],
      };
      if (rule.direction === "inbound") {
        await ec2.send(new RevokeSecurityGroupIngressCommand(input));
      } else {
        await ec2.send(new RevokeSecurityGroupEgressCommand(input));
      }
      return { groupId };
    },
    onSuccess: ({ groupId }) => {
      void qc.invalidateQueries({ queryKey: ["ec2", "sg", groupId] });
      void qc.invalidateQueries({ queryKey: ["ec2", "sgs"] });
    },
  });
}
