import {
  Activity,
  Archive,
  ArrowLeftRight,
  Bell,
  Boxes,
  Cloud,
  Container,
  Database,
  Eye,
  FileCode,
  Flame,
  GitBranch,
  Globe,
  HardDrive,
  Hammer,
  Key,
  KeyRound,
  Lock,
  type LucideIcon,
  Mail,
  Map,
  MessageSquare,
  Network,
  Package,
  Rocket,
  Scale,
  Search,
  Server,
  ServerCog,
  Settings,
  Shield,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  TrendingUp,
  UserCircle,
  Webhook,
  Workflow,
  Wrench,
  Zap,
  type LucideProps,
} from "lucide-react";

const ICON_MAP: Record<string, LucideIcon> = {
  // Compute
  lambda: Zap,
  ec2: Server,
  ecs: Container,
  eks: Boxes,
  ecr: Package,
  autoscaling: TrendingUp,
  // Storage
  s3: HardDrive,
  backup: Archive,
  transfer: ArrowLeftRight,
  // Database
  dynamodb: Database,
  rds: Database,
  elasticache: Activity,
  // Messaging
  sqs: MessageSquare,
  sns: Bell,
  ses: Mail,
  eventbridge: Webhook,
  scheduler: Webhook,
  msk: GitBranch,
  stepfunctions: Workflow,
  // Networking
  vpc: Network,
  "security-groups": Shield,
  apigateway: Globe,
  route53: Map,
  elbv2: Scale,
  // Security
  iam: UserCircle,
  sts: KeyRound,
  kms: Key,
  secretsmanager: Lock,
  acm: ShieldCheck,
  cognito: UserCircle,
  // Analytics
  athena: Search,
  opensearch: Search,
  glue: Wrench,
  kinesis: Activity,
  firehose: Flame,
  cloudwatch: Eye,
  // ML
  bedrock: Sparkles,
  // Other
  cloudformation: FileCode,
  ssm: Settings,
  appconfig: SlidersHorizontal,
  codebuild: Hammer,
  codedeploy: Rocket,
};

export function ServiceIcon({ slug, ...props }: { slug: string } & LucideProps) {
  const Icon = ICON_MAP[slug] ?? Cloud;
  return <Icon {...props} />;
}

export const GROUP_ICONS: Record<string, LucideIcon> = {
  Compute: ServerCog,
  Storage: HardDrive,
  Database: Database,
  Messaging: MessageSquare,
  Networking: Globe,
  Security: ShieldCheck,
  Analytics: Activity,
  ML: Sparkles,
  Other: Boxes,
};
