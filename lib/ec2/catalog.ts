/**
 * Pure data + helpers for EC2. No React, no SDK — fully unit-testable.
 */

export interface AmiEntry {
  id: string;
  image: string;
  label: string;
}

/** The 6 fixed AMI IDs Floci supports. Unknown IDs silently default to amazonlinux2023. */
export const AMI_CATALOG: AmiEntry[] = [
  {
    id: "ami-amazonlinux2023",
    image: "public.ecr.aws/amazonlinux/amazonlinux:2023",
    label: "Amazon Linux 2023",
  },
  {
    id: "ami-amazonlinux2",
    image: "public.ecr.aws/amazonlinux/amazonlinux:2",
    label: "Amazon Linux 2",
  },
  {
    id: "ami-ubuntu2204",
    image: "public.ecr.aws/docker/library/ubuntu:22.04",
    label: "Ubuntu 22.04",
  },
  {
    id: "ami-ubuntu2004",
    image: "public.ecr.aws/docker/library/ubuntu:20.04",
    label: "Ubuntu 20.04",
  },
  {
    id: "ami-debian12",
    image: "public.ecr.aws/docker/library/debian:12",
    label: "Debian 12",
  },
  {
    id: "ami-alpine",
    image: "public.ecr.aws/docker/library/alpine:latest",
    label: "Alpine Linux",
  },
];

export const AMI_BY_ID = new Map(AMI_CATALOG.map((a) => [a.id, a]));

/** Human-readable label for a Floci AMI ID. */
export function amiLabel(amiId: string): string {
  return AMI_BY_ID.get(amiId)?.label ?? amiId;
}

/** Map EC2 instance state names to existing status tokens. */
export function stateToStatusToken(
  state: string | undefined,
): "warn" | "ok" | "err" | "faint" {
  switch (state) {
    case "pending":
      return "warn";
    case "running":
      return "ok";
    case "stopping":
    case "stopped":
      return "err";
    case "terminated":
    case "shutting-down":
      return "faint";
    default:
      return "warn";
  }
}

/** Simple validation for instance IDs. */
export function isValidInstanceId(id: string): boolean {
  return /^i-[a-f0-9]+$/i.test(id);
}

/** Curated short list of instance types for the launch form. */
export const EC2_INSTANCE_TYPES = [
  "t2.micro",
  "t2.small",
  "t2.medium",
  "t3.micro",
  "t3.small",
  "t3.medium",
  "m5.large",
  "m5.xlarge",
] as const;

export type EC2InstanceType = (typeof EC2_INSTANCE_TYPES)[number];
