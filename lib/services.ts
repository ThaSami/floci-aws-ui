export const SERVICE_GROUPS = [
  "Compute",
  "Storage",
  "Database",
  "Messaging",
  "Networking",
  "Security",
  "Analytics",
  "ML",
  "Other",
] as const;

export type ServiceGroup = (typeof SERVICE_GROUPS)[number];

export type Service = {
  slug: string;
  name: string;
  group: ServiceGroup;
  description: string;
  cliExample: string;
  active: boolean;
};

export const SERVICES: Service[] = [
  // Compute
  {
    slug: "lambda",
    name: "Lambda",
    group: "Compute",
    description: "Run code without provisioning servers — Floci runs your handlers in Docker.",
    cliExample: "aws --endpoint-url http://localhost:4566 lambda list-functions",
    active: false,
  },
  {
    slug: "ec2",
    name: "EC2",
    group: "Compute",
    description: "Virtual servers backed by Docker on your machine.",
    cliExample: "aws --endpoint-url http://localhost:4566 ec2 describe-instances",
    active: true,
  },
  {
    slug: "ecs",
    name: "ECS",
    group: "Compute",
    description: "Elastic Container Service — run task definitions locally.",
    cliExample: "aws --endpoint-url http://localhost:4566 ecs list-clusters",
    active: false,
  },
  {
    slug: "eks",
    name: "EKS",
    group: "Compute",
    description: "Managed Kubernetes — Floci spins up real k3s under the hood.",
    cliExample: "aws --endpoint-url http://localhost:4566 eks list-clusters",
    active: false,
  },
  {
    slug: "ecr",
    name: "ECR",
    group: "Compute",
    description: "Elastic Container Registry — push and pull images.",
    cliExample: "aws --endpoint-url http://localhost:4566 ecr describe-repositories",
    active: false,
  },
  {
    slug: "autoscaling",
    name: "Auto Scaling",
    group: "Compute",
    description: "Scale EC2 fleets up and down on demand.",
    cliExample: "aws --endpoint-url http://localhost:4566 autoscaling describe-auto-scaling-groups",
    active: false,
  },

  // Storage
  {
    slug: "s3",
    name: "S3",
    group: "Storage",
    description: "Object storage — buckets, prefixes, presigned URLs.",
    cliExample: "aws --endpoint-url http://localhost:4566 s3 ls",
    active: true,
  },
  {
    slug: "backup",
    name: "AWS Backup",
    group: "Storage",
    description: "Centralized backup across AWS services.",
    cliExample: "aws --endpoint-url http://localhost:4566 backup list-backup-vaults",
    active: false,
  },
  {
    slug: "transfer",
    name: "Transfer Family",
    group: "Storage",
    description: "Managed SFTP, FTP, FTPS over S3.",
    cliExample: "aws --endpoint-url http://localhost:4566 transfer list-servers",
    active: false,
  },

  // Database
  {
    slug: "dynamodb",
    name: "DynamoDB",
    group: "Database",
    description: "Serverless key-value and document store.",
    cliExample: "aws --endpoint-url http://localhost:4566 dynamodb list-tables",
    active: false,
  },
  {
    slug: "rds",
    name: "RDS",
    group: "Database",
    description: "PostgreSQL / MySQL / MariaDB — real containers, real engines.",
    cliExample: "aws --endpoint-url http://localhost:4566 rds describe-db-instances",
    active: false,
  },
  {
    slug: "elasticache",
    name: "ElastiCache",
    group: "Database",
    description: "Managed Redis / Memcached — Docker-backed.",
    cliExample: "aws --endpoint-url http://localhost:4566 elasticache describe-cache-clusters",
    active: false,
  },

  // Messaging
  {
    slug: "sqs",
    name: "SQS",
    group: "Messaging",
    description: "Simple queues — standard and FIFO. Peek messages, watch depth tick.",
    cliExample: "aws --endpoint-url http://localhost:4566 sqs list-queues",
    active: true,
  },
  {
    slug: "sns",
    name: "SNS",
    group: "Messaging",
    description: "Publish-subscribe topics — fan-out to SQS, Lambda, email.",
    cliExample: "aws --endpoint-url http://localhost:4566 sns list-topics",
    active: false,
  },
  {
    slug: "ses",
    name: "SES",
    group: "Messaging",
    description: "Simple Email Service — captured locally for inspection.",
    cliExample: "aws --endpoint-url http://localhost:4566 ses list-identities",
    active: false,
  },
  {
    slug: "eventbridge",
    name: "EventBridge",
    group: "Messaging",
    description: "Event bus with rules and pattern matching.",
    cliExample: "aws --endpoint-url http://localhost:4566 events list-event-buses",
    active: false,
  },
  {
    slug: "scheduler",
    name: "EventBridge Scheduler",
    group: "Messaging",
    description: "Schedule recurring or one-time events.",
    cliExample: "aws --endpoint-url http://localhost:4566 scheduler list-schedules",
    active: false,
  },
  {
    slug: "msk",
    name: "MSK",
    group: "Messaging",
    description: "Managed Kafka — real Kafka in a sidecar container.",
    cliExample: "aws --endpoint-url http://localhost:4566 kafka list-clusters",
    active: false,
  },
  {
    slug: "stepfunctions",
    name: "Step Functions",
    group: "Messaging",
    description: "Serverless workflow orchestration with state machines.",
    cliExample: "aws --endpoint-url http://localhost:4566 stepfunctions list-state-machines",
    active: false,
  },

  // Networking
  {
    slug: "vpc",
    name: "VPC",
    group: "Networking",
    description: "Virtual private clouds — Floci stores subnets, route tables, and IGWs as API metadata.",
    cliExample: "aws --endpoint-url http://localhost:4566 ec2 describe-vpcs",
    active: true,
  },
  {
    slug: "security-groups",
    name: "Security Groups",
    group: "Networking",
    description: "Inbound and outbound rule sets — stored by Floci, not enforced at the network level.",
    cliExample: "aws --endpoint-url http://localhost:4566 ec2 describe-security-groups",
    active: true,
  },
  {
    slug: "route-tables",
    name: "Route Tables",
    group: "Networking",
    description: "Routing tables with destination CIDR and target mapping — stored by Floci, not enforced.",
    cliExample: "aws --endpoint-url http://localhost:4566 ec2 describe-route-tables",
    active: true,
  },
  {
    slug: "internet-gateways",
    name: "Internet Gateways",
    group: "Networking",
    description: "VPC internet gateways — API metadata only, no real NAT or egress filtering.",
    cliExample: "aws --endpoint-url http://localhost:4566 ec2 describe-internet-gateways",
    active: true,
  },
  {
    slug: "apigateway",
    name: "API Gateway",
    group: "Networking",
    description: "REST (v1) and HTTP (v2) APIs, with WebSocket support.",
    cliExample: "aws --endpoint-url http://localhost:4566 apigateway get-rest-apis",
    active: false,
  },
  {
    slug: "route53",
    name: "Route 53",
    group: "Networking",
    description: "DNS and health checks for AWS-hosted services.",
    cliExample: "aws --endpoint-url http://localhost:4566 route53 list-hosted-zones",
    active: false,
  },
  {
    slug: "elbv2",
    name: "ELB v2",
    group: "Networking",
    description: "Application and Network load balancers.",
    cliExample: "aws --endpoint-url http://localhost:4566 elbv2 describe-load-balancers",
    active: false,
  },

  // Security
  {
    slug: "iam",
    name: "IAM",
    group: "Security",
    description: "Users, roles, and policies — no real enforcement in defaults.",
    cliExample: "aws --endpoint-url http://localhost:4566 iam list-users",
    active: false,
  },
  {
    slug: "sts",
    name: "STS",
    group: "Security",
    description: "Temporary credentials and AssumeRole flows.",
    cliExample: "aws --endpoint-url http://localhost:4566 sts get-caller-identity",
    active: false,
  },
  {
    slug: "kms",
    name: "KMS",
    group: "Security",
    description: "Keys, encryption, decryption.",
    cliExample: "aws --endpoint-url http://localhost:4566 kms list-keys",
    active: false,
  },
  {
    slug: "secretsmanager",
    name: "Secrets Manager",
    group: "Security",
    description: "Store and rotate secrets, integrate with RDS.",
    cliExample: "aws --endpoint-url http://localhost:4566 secretsmanager list-secrets",
    active: false,
  },
  {
    slug: "acm",
    name: "ACM",
    group: "Security",
    description: "Certificate manager — request and list certs.",
    cliExample: "aws --endpoint-url http://localhost:4566 acm list-certificates",
    active: false,
  },
  {
    slug: "cognito",
    name: "Cognito",
    group: "Security",
    description: "User pools and identity pools for app auth.",
    cliExample: "aws --endpoint-url http://localhost:4566 cognito-idp list-user-pools --max-results 60",
    active: false,
  },

  // Analytics
  {
    slug: "athena",
    name: "Athena",
    group: "Analytics",
    description: "Serverless SQL over S3 — DuckDB sidecar in Floci.",
    cliExample: "aws --endpoint-url http://localhost:4566 athena list-work-groups",
    active: false,
  },
  {
    slug: "opensearch",
    name: "OpenSearch",
    group: "Analytics",
    description: "Managed search and analytics — real OpenSearch container.",
    cliExample: "aws --endpoint-url http://localhost:4566 opensearch list-domain-names",
    active: false,
  },
  {
    slug: "glue",
    name: "Glue",
    group: "Analytics",
    description: "ETL service — catalog tables and run jobs.",
    cliExample: "aws --endpoint-url http://localhost:4566 glue get-databases",
    active: false,
  },
  {
    slug: "kinesis",
    name: "Kinesis",
    group: "Analytics",
    description: "Real-time data streams — put records, read shards.",
    cliExample: "aws --endpoint-url http://localhost:4566 kinesis list-streams",
    active: false,
  },
  {
    slug: "firehose",
    name: "Data Firehose",
    group: "Analytics",
    description: "Streaming data delivery to S3, OpenSearch, Redshift.",
    cliExample: "aws --endpoint-url http://localhost:4566 firehose list-delivery-streams",
    active: false,
  },
  {
    slug: "cloudwatch",
    name: "CloudWatch",
    group: "Analytics",
    description: "Metrics, logs, and alarms.",
    cliExample: "aws --endpoint-url http://localhost:4566 cloudwatch list-metrics",
    active: false,
  },

  // ML
  {
    slug: "bedrock",
    name: "Bedrock Runtime",
    group: "ML",
    description: "Invoke foundation models via the Bedrock wire protocol.",
    cliExample: "aws --endpoint-url http://localhost:4566 bedrock-runtime invoke-model --model-id anthropic.claude-v2 --body '{}' /dev/stdout",
    active: false,
  },

  // Other
  {
    slug: "cloudformation",
    name: "CloudFormation",
    group: "Other",
    description: "Deploy stacks of resources from templates.",
    cliExample: "aws --endpoint-url http://localhost:4566 cloudformation list-stacks",
    active: false,
  },
  {
    slug: "ssm",
    name: "SSM Parameter Store",
    group: "Other",
    description: "Hierarchical key-value config with versioning.",
    cliExample: "aws --endpoint-url http://localhost:4566 ssm describe-parameters",
    active: false,
  },
  {
    slug: "appconfig",
    name: "AppConfig",
    group: "Other",
    description: "Feature flags and dynamic configuration.",
    cliExample: "aws --endpoint-url http://localhost:4566 appconfig list-applications",
    active: false,
  },
  {
    slug: "codebuild",
    name: "CodeBuild",
    group: "Other",
    description: "Build projects locally with real Docker runners.",
    cliExample: "aws --endpoint-url http://localhost:4566 codebuild list-projects",
    active: false,
  },
  {
    slug: "codedeploy",
    name: "CodeDeploy",
    group: "Other",
    description: "Application deployment orchestration.",
    cliExample: "aws --endpoint-url http://localhost:4566 codedeploy list-applications",
    active: false,
  },
];

export const ACTIVE_SERVICES = SERVICES.filter((s) => s.active);
export const COMING_SOON_SERVICES = SERVICES.filter((s) => !s.active);

export function getService(slug: string): Service | undefined {
  return SERVICES.find((s) => s.slug === slug);
}

export function getServicesByGroup(group: ServiceGroup): Service[] {
  return SERVICES.filter((s) => s.group === group);
}
