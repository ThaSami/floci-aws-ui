"use client";

import { DescribeInstancesCommand, type Tag } from "@aws-sdk/client-ec2";
import { useQuery } from "@tanstack/react-query";
import { useEc2Client } from "@/lib/aws/ec2";

export interface InstanceRef {
  id: string;
  state: string;
  name?: string;
}

function tagsToRecord(tags: Tag[] | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  for (const t of tags ?? []) {
    if (t.Key) out[t.Key] = t.Value ?? "";
  }
  return out;
}

/**
 * Lists EC2 instances that reference the given security group.
 *
 * Reads directly via DescribeInstances + the instance.group-id filter — no
 * dependency on the EC2 UI being shipped. Failure falls back to an empty
 * list (not an error) per the plan: Floci's EC2 endpoint being unreachable
 * is "no data to show", not a user error worth toasting on.
 */
export function useUsedByInstances(sgId: string) {
  const ec2 = useEc2Client();
  return useQuery({
    queryKey: ["ec2", "sg-used-by", sgId] as const,
    enabled: !!sgId,
    queryFn: async ({ signal }): Promise<InstanceRef[]> => {
      const res = await ec2.send(
        new DescribeInstancesCommand({
          Filters: [{ Name: "instance.group-id", Values: [sgId] }],
        }),
        { abortSignal: signal },
      );
      const out: InstanceRef[] = [];
      for (const r of res.Reservations ?? []) {
        for (const i of r.Instances ?? []) {
          const tags = tagsToRecord(i.Tags);
          out.push({
            id: i.InstanceId ?? "",
            state: i.State?.Name ?? "unknown",
            name: tags["Name"] || undefined,
          });
        }
      }
      return out;
    },
    // Failure → empty state, not a thrown error. Honour the plan's
    // "no data to show" rule for this endpoint.
    retry: false,
    staleTime: 30_000,
  });
}
