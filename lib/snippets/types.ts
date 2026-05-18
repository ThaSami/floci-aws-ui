export type Language = "boto3" | "js-v3" | "java-v2" | "cli";

export const LANGUAGE_LABELS: Record<Language, string> = {
  boto3: "boto3",
  "js-v3": "AWS SDK v3 (JS/TS)",
  "java-v2": "AWS SDK v2 (Java)",
  cli: "AWS CLI",
};

export const LANGUAGE_FILE_EXT: Record<Language, string> = {
  boto3: "py",
  "js-v3": "ts",
  "java-v2": "java",
  cli: "sh",
};

export interface SnippetContext {
  /** User-facing endpoint, what the user pastes (e.g. http://localhost:4566). */
  endpoint: string;
  /** Region the active client targets — Floci ignores it, but the SDK requires one. */
  region: string;
  /** S3 bucket if applicable. */
  bucket?: string;
  /** S3 prefix (folder); included verbatim in path-style URLs. */
  prefix?: string;
  /** S3 object key. */
  objectKey?: string;
  /** SQS queue URL as Floci returns it (used by CLI / SDKs). */
  queueUrl?: string;
  /** SQS queue name, for create-queue and FIFO hints. */
  queueName?: string;
  /** SQS — true for FIFO queues. */
  fifo?: boolean;
  /** EC2 instance ID. */
  instanceId?: string;
  /** EC2 AMI ID. */
  amiId?: string;
  /** EC2 instance type. */
  instanceType?: string;
  /** EC2 — VPC id (vpc-…) for VPC-scoped snippets. */
  vpcId?: string;
  /** EC2 — security group id (sg-…) for SG snippets. */
  sgId?: string;
  /** EC2 — security group name, useful in CLI examples. */
  sgName?: string;
  /** EC2 — CIDR block for create-vpc / authorize-ingress examples. */
  cidr?: string;
  /** EC2 — availability zone for create-subnet examples. */
  availabilityZone?: string;
  /** EC2 — subnet CIDR for create-subnet examples (distinct from parent VPC `cidr`). */
  subnetCidr?: string;
  /** EC2 — subnet id for association snippets. */
  subnetId?: string;
  /** EC2 — route table id (rtb-…) for route-table snippets. */
  rtId?: string;
  /** EC2 — internet gateway id (igw-…) for IGW snippets. */
  igwId?: string;
  /** EC2 — route destination CIDR for create-route examples. */
  routeDestination?: string;
  /** EC2 — route target for create-route examples. */
  routeTarget?: { kind: "igw" | "instance" | "eni"; id: string };
}

export interface SnippetTopic {
  id: string;
  /** Group key used for ordering / labelling in the picker. */
  group: "S3" | "SQS" | "EC2";
  /** Short title shown in the picker / tab strip. */
  label: string;
  /** One-liner explaining what the snippet does. */
  description: string;
  /** Returns the rendered snippet for the given language. */
  render: Record<Language, (ctx: SnippetContext) => string>;
}
