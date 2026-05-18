"use client";

import {
  DescribeInstancesCommand,
  DescribeImagesCommand,
  RunInstancesCommand,
  StartInstancesCommand,
  StopInstancesCommand,
  RebootInstancesCommand,
  TerminateInstancesCommand,
  CreateTagsCommand,
  DeleteTagsCommand,
  DescribeTagsCommand,
  DescribeSecurityGroupsCommand,
} from "@aws-sdk/client-ec2";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEc2Client } from "@/lib/aws/ec2-client";
import { setInstanceCount } from "@/lib/hooks/use-instance-count";
import { AMI_BY_ID, EC2InstanceType } from "@/lib/ec2/catalog";
import type { Tag } from "@aws-sdk/client-ec2";

export interface InstanceRow {
  id: string;
  type: string;
  ami: string;
  state: string;
  stateName: string;
  publicIp?: string;
  privateIp?: string;
  launchTime?: Date;
  az?: string;
  vpcId?: string;
  subnetId?: string;
  keyName?: string;
  securityGroups: { id: string; name: string }[];
  tags: Tag[];
  name: string;
}

const INSTANCES_KEY = ["ec2", "instances"] as const;
const IMAGES_KEY = ["ec2", "images"] as const;
const SECURITY_GROUPS_KEY = ["ec2", "security-groups"] as const;

export function useInstances(autoRefresh: boolean) {
  const ec2 = useEc2Client();
  return useQuery({
    queryKey: INSTANCES_KEY,
    queryFn: async ({ signal }): Promise<InstanceRow[]> => {
      const res = await ec2.send(
        new DescribeInstancesCommand({}),
        { abortSignal: signal },
      );
      const rows: InstanceRow[] = [];
      let running = 0;
      for (const r of res.Reservations ?? []) {
        for (const inst of r.Instances ?? []) {
          const stateName = inst.State?.Name ?? "unknown";
          if (stateName === "running") running++;
          const tags = inst.Tags ?? [];
          const nameTag = tags.find((t) => t.Key === "Name");
          rows.push({
            id: inst.InstanceId ?? "",
            type: inst.InstanceType ?? "",
            ami: inst.ImageId ?? "",
            state: inst.State?.Name ?? "unknown",
            stateName,
            publicIp: inst.PublicIpAddress,
            privateIp: inst.PrivateIpAddress,
            launchTime: inst.LaunchTime ? new Date(inst.LaunchTime) : undefined,
            az: inst.Placement?.AvailabilityZone,
            vpcId: inst.VpcId,
            subnetId: inst.SubnetId,
            keyName: inst.KeyName,
            securityGroups:
              inst.SecurityGroups?.map((sg) => ({
                id: sg.GroupId ?? "",
                name: sg.GroupName ?? "",
              })) ?? [],
            tags,
            name: nameTag?.Value ?? inst.InstanceId ?? "",
          });
        }
      }
      setInstanceCount(running);
      return rows;
    },
    staleTime: 2_000,
    refetchInterval: autoRefresh ? 5_000 : false,
    refetchIntervalInBackground: false,
  });
}

export function useImages() {
  const ec2 = useEc2Client();
  return useQuery({
    queryKey: IMAGES_KEY,
    queryFn: async ({ signal }): Promise<{ id: string; label: string }[]> => {
      const res = await ec2.send(
        new DescribeImagesCommand({ Owners: ["self"] }),
        { abortSignal: signal },
      );
      const builtIn = Array.from(AMI_BY_ID.entries()).map(([id, entry]) => ({
        id,
        label: entry.label,
      }));
      const fromFloci =
        res.Images?.map((img) => ({
          id: img.ImageId ?? "",
          label: img.Name ?? img.ImageId ?? "",
        })) ?? [];
      // Deduplicate — prefer built-in labels for known IDs.
      const seen = new Set(builtIn.map((b) => b.id));
      return [...builtIn, ...fromFloci.filter((f) => !seen.has(f.id))];
    },
    staleTime: 60_000 * 60, // 1 hour — the catalogue is fixed.
    refetchInterval: false,
  });
}

export function useSecurityGroups() {
  const ec2 = useEc2Client();
  return useQuery({
    queryKey: SECURITY_GROUPS_KEY,
    queryFn: async ({ signal }) => {
      const res = await ec2.send(
        new DescribeSecurityGroupsCommand({}),
        { abortSignal: signal },
      );
      return (
        res.SecurityGroups?.map((sg) => ({
          id: sg.GroupId ?? "",
          name: sg.GroupName ?? "",
          description: sg.Description ?? "",
        })) ?? []
      );
    },
    staleTime: 60_000 * 5,
    refetchInterval: false,
  });
}

export interface LaunchInput {
  name: string;
  amiId: string;
  instanceType: EC2InstanceType;
  securityGroupId?: string;
  keyName?: string;
  userData?: string;
}

export function useLaunchInstance() {
  const ec2 = useEc2Client();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: LaunchInput) => {
      const tags: Tag[] = [];
      if (input.name) tags.push({ Key: "Name", Value: input.name });
      const res = await ec2.send(
        new RunInstancesCommand({
          ImageId: input.amiId,
          InstanceType: input.instanceType,
          MinCount: 1,
          MaxCount: 1,
          SecurityGroupIds: input.securityGroupId ? [input.securityGroupId] : undefined,
          KeyName: input.keyName,
          UserData: input.userData
            ? Buffer.from(input.userData).toString("base64")
            : undefined,
          TagSpecifications: tags.length
            ? [
                {
                  ResourceType: "instance",
                  Tags: tags,
                },
              ]
            : undefined,
        }),
      );
      return res.Instances?.[0]?.InstanceId ?? "";
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: INSTANCES_KEY });
    },
  });
}

export function useStartInstances() {
  const ec2 = useEc2Client();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (ids: string[]) => {
      const res = await ec2.send(new StartInstancesCommand({ InstanceIds: ids }));
      return res.StartingInstances ?? [];
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: INSTANCES_KEY });
    },
  });
}

export function useStopInstances() {
  const ec2 = useEc2Client();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (ids: string[]) => {
      const res = await ec2.send(new StopInstancesCommand({ InstanceIds: ids }));
      return res.StoppingInstances ?? [];
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: INSTANCES_KEY });
    },
  });
}

export function useRebootInstances() {
  const ec2 = useEc2Client();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (ids: string[]) => {
      await ec2.send(new RebootInstancesCommand({ InstanceIds: ids }));
      return ids;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: INSTANCES_KEY });
    },
  });
}

export function useTerminateInstances() {
  const ec2 = useEc2Client();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (ids: string[]) => {
      const res = await ec2.send(new TerminateInstancesCommand({ InstanceIds: ids }));
      return res.TerminatingInstances ?? [];
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: INSTANCES_KEY });
    },
  });
}

export interface TagEditInput {
  id: string;
  tags: Tag[];
}

export function useCreateTags() {
  const ec2 = useEc2Client();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, tags }: TagEditInput) => {
      await ec2.send(new CreateTagsCommand({ Resources: [id], Tags: tags }));
      return id;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: INSTANCES_KEY });
    },
  });
}

export function useDeleteTags() {
  const ec2 = useEc2Client();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, tags }: TagEditInput) => {
      await ec2.send(
        new DeleteTagsCommand({
          Resources: [id],
          Tags: tags.map((t) => ({ Key: t.Key, Value: t.Value })),
        }),
      );
      return id;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: INSTANCES_KEY });
    },
  });
}

export function useDescribeTags(instanceId: string | undefined) {
  const ec2 = useEc2Client();
  return useQuery({
    queryKey: ["ec2", "tags", instanceId],
    queryFn: async ({ signal }): Promise<Tag[]> => {
      if (!instanceId) return [];
      const res = await ec2.send(
        new DescribeTagsCommand({
          Filters: [{ Name: "resource-id", Values: [instanceId] }],
        }),
        { abortSignal: signal },
      );
      return (
        res.Tags?.map((t) => ({
          Key: t.Key ?? "",
          Value: t.Value ?? "",
        })) ?? []
      );
    },
    enabled: !!instanceId,
    staleTime: 2_000,
  });
}
