import type { SnippetContext, SnippetTopic } from "./types";

const bucket = (ctx: SnippetContext) => ctx.bucket ?? "my-bucket";
const prefix = (ctx: SnippetContext) => ctx.prefix ?? "";
const keyOrDefault = (ctx: SnippetContext) =>
  ctx.objectKey ?? `${prefix(ctx)}file.txt`;
const queueName = (ctx: SnippetContext) => ctx.queueName ?? "my-queue";
const queueUrl = (ctx: SnippetContext) =>
  ctx.queueUrl ?? `${ctx.endpoint}/000000000000/${queueName(ctx)}`;
const vpcCidr = (ctx: SnippetContext) => ctx.cidr ?? "10.0.0.0/16";
const vpcIdOrPlaceholder = (ctx: SnippetContext) => ctx.vpcId ?? "vpc-xxxxxxxx";
const subnetCidr = (ctx: SnippetContext) => ctx.subnetCidr ?? "10.0.1.0/24";
const az = (ctx: SnippetContext) => ctx.availabilityZone ?? `${ctx.region}a`;
const sgId = (ctx: SnippetContext) => ctx.sgId ?? "sg-xxxxxxxx";
const sgName = (ctx: SnippetContext) => ctx.sgName ?? "my-sg";

const instanceId = (ctx: SnippetContext) => ctx.instanceId ?? "i-1234567890abcdef0";
const amiId = (ctx: SnippetContext) => ctx.amiId ?? "ami-amazonlinux2023";
const instanceType = (ctx: SnippetContext) => ctx.instanceType ?? "t2.micro";

const rtId = (ctx: SnippetContext) => ctx.rtId ?? "rtb-xxxxxxxx";
const igwId = (ctx: SnippetContext) => ctx.igwId ?? "igw-xxxxxxxx";
const routeDest = (ctx: SnippetContext) => ctx.routeDestination ?? "0.0.0.0/0";
const routeTarget = (ctx: SnippetContext) => ctx.routeTarget ?? { kind: "igw", id: "igw-xxxxxxxx" };
const subnetIdOrPlaceholder = (ctx: SnippetContext) => ctx.subnetId ?? "subnet-xxxxxxxx";

// --- S3 ---------------------------------------------------------------------

const s3ListBuckets: SnippetTopic = {
  id: "s3-list-buckets",
  group: "S3",
  label: "List buckets",
  description: "Show every bucket Floci is currently hosting.",
  render: {
    boto3: (ctx) => `import boto3

s3 = boto3.client(
    "s3",
    endpoint_url="${ctx.endpoint}",
    region_name="${ctx.region}",
    aws_access_key_id="test",
    aws_secret_access_key="test",
)

resp = s3.list_buckets()
for b in resp["Buckets"]:
    print(b["Name"])
`,
    "js-v3": (ctx) => `import { S3Client, ListBucketsCommand } from "@aws-sdk/client-s3";

const s3 = new S3Client({
  endpoint: "${ctx.endpoint}",
  region: "${ctx.region}",
  credentials: { accessKeyId: "test", secretAccessKey: "test" },
  forcePathStyle: true,
});

const res = await s3.send(new ListBucketsCommand({}));
res.Buckets?.forEach((b) => console.log(b.Name));
`,
    "java-v2": (ctx) => `import software.amazon.awssdk.auth.credentials.*;
import software.amazon.awssdk.regions.Region;
import software.amazon.awssdk.services.s3.S3Client;

import java.net.URI;

S3Client s3 = S3Client.builder()
    .endpointOverride(URI.create("${ctx.endpoint}"))
    .region(Region.of("${ctx.region}"))
    .credentialsProvider(StaticCredentialsProvider.create(
        AwsBasicCredentials.create("test", "test")))
    .forcePathStyle(true)
    .build();

s3.listBuckets().buckets()
    .forEach(b -> System.out.println(b.name()));
`,
    cli: (ctx) =>
      `aws --endpoint-url ${ctx.endpoint} --region ${ctx.region} s3 ls`,
  },
};

const s3ListObjects: SnippetTopic = {
  id: "s3-list-objects",
  group: "S3",
  label: "List objects",
  description: "Page through objects under the current prefix.",
  render: {
    boto3: (ctx) => `import boto3

s3 = boto3.client(
    "s3",
    endpoint_url="${ctx.endpoint}",
    region_name="${ctx.region}",
    aws_access_key_id="test",
    aws_secret_access_key="test",
)

paginator = s3.get_paginator("list_objects_v2")
for page in paginator.paginate(Bucket="${bucket(ctx)}", Prefix="${prefix(ctx)}"):
    for obj in page.get("Contents", []):
        print(obj["Key"], obj["Size"])
`,
    "js-v3": (ctx) => `import { S3Client, ListObjectsV2Command } from "@aws-sdk/client-s3";

const s3 = new S3Client({
  endpoint: "${ctx.endpoint}",
  region: "${ctx.region}",
  credentials: { accessKeyId: "test", secretAccessKey: "test" },
  forcePathStyle: true,
});

let token: string | undefined;
do {
  const res = await s3.send(new ListObjectsV2Command({
    Bucket: "${bucket(ctx)}",
    Prefix: "${prefix(ctx)}",
    ContinuationToken: token,
  }));
  res.Contents?.forEach((o) => console.log(o.Key, o.Size));
  token = res.NextContinuationToken;
} while (token);
`,
    "java-v2": (ctx) => `import software.amazon.awssdk.auth.credentials.*;
import software.amazon.awssdk.regions.Region;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.model.ListObjectsV2Request;

import java.net.URI;

S3Client s3 = S3Client.builder()
    .endpointOverride(URI.create("${ctx.endpoint}"))
    .region(Region.of("${ctx.region}"))
    .credentialsProvider(StaticCredentialsProvider.create(
        AwsBasicCredentials.create("test", "test")))
    .forcePathStyle(true)
    .build();

s3.listObjectsV2Paginator(ListObjectsV2Request.builder()
        .bucket("${bucket(ctx)}")
        .prefix("${prefix(ctx)}")
        .build())
    .contents()
    .forEach(o -> System.out.println(o.key() + " " + o.size()));
`,
    cli: (ctx) =>
      `aws --endpoint-url ${ctx.endpoint} --region ${ctx.region} s3api list-objects-v2 \\
  --bucket ${bucket(ctx)}${prefix(ctx) ? ` --prefix ${prefix(ctx)}` : ""}`,
  },
};

const s3PutObject: SnippetTopic = {
  id: "s3-put-object",
  group: "S3",
  label: "Upload object",
  description: "PUT a local file to the current bucket / prefix.",
  render: {
    boto3: (ctx) => `import boto3

s3 = boto3.client(
    "s3",
    endpoint_url="${ctx.endpoint}",
    region_name="${ctx.region}",
    aws_access_key_id="test",
    aws_secret_access_key="test",
)

s3.upload_file("./file.txt", "${bucket(ctx)}", "${keyOrDefault(ctx)}")
`,
    "js-v3": (ctx) => `import { readFileSync } from "node:fs";
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";

const s3 = new S3Client({
  endpoint: "${ctx.endpoint}",
  region: "${ctx.region}",
  credentials: { accessKeyId: "test", secretAccessKey: "test" },
  forcePathStyle: true,
});

await s3.send(new PutObjectCommand({
  Bucket: "${bucket(ctx)}",
  Key: "${keyOrDefault(ctx)}",
  Body: readFileSync("./file.txt"),
}));
`,
    "java-v2": (ctx) => `import software.amazon.awssdk.auth.credentials.*;
import software.amazon.awssdk.core.sync.RequestBody;
import software.amazon.awssdk.regions.Region;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.model.PutObjectRequest;

import java.net.URI;
import java.nio.file.Paths;

S3Client s3 = S3Client.builder()
    .endpointOverride(URI.create("${ctx.endpoint}"))
    .region(Region.of("${ctx.region}"))
    .credentialsProvider(StaticCredentialsProvider.create(
        AwsBasicCredentials.create("test", "test")))
    .forcePathStyle(true)
    .build();

s3.putObject(PutObjectRequest.builder()
        .bucket("${bucket(ctx)}")
        .key("${keyOrDefault(ctx)}")
        .build(),
    RequestBody.fromFile(Paths.get("./file.txt")));
`,
    cli: (ctx) =>
      `aws --endpoint-url ${ctx.endpoint} --region ${ctx.region} s3 cp \\
  ./file.txt s3://${bucket(ctx)}/${keyOrDefault(ctx)}`,
  },
};

// --- SQS --------------------------------------------------------------------

const sqsCreateQueue: SnippetTopic = {
  id: "sqs-create-queue",
  group: "SQS",
  label: "Create queue",
  description: "Stand up a Standard or FIFO queue.",
  render: {
    boto3: (ctx) => {
      const attrs = ctx.fifo
        ? `, Attributes={"FifoQueue": "true", "ContentBasedDeduplication": "true"}`
        : "";
      return `import boto3

sqs = boto3.client(
    "sqs",
    endpoint_url="${ctx.endpoint}",
    region_name="${ctx.region}",
    aws_access_key_id="test",
    aws_secret_access_key="test",
)

resp = sqs.create_queue(QueueName="${queueName(ctx)}"${attrs})
print(resp["QueueUrl"])
`;
    },
    "js-v3": (ctx) => {
      const attrs = ctx.fifo
        ? `,\n  Attributes: { FifoQueue: "true", ContentBasedDeduplication: "true" }`
        : "";
      return `import { SQSClient, CreateQueueCommand } from "@aws-sdk/client-sqs";

const sqs = new SQSClient({
  endpoint: "${ctx.endpoint}",
  region: "${ctx.region}",
  credentials: { accessKeyId: "test", secretAccessKey: "test" },
});

const res = await sqs.send(new CreateQueueCommand({
  QueueName: "${queueName(ctx)}"${attrs},
}));
console.log(res.QueueUrl);
`;
    },
    "java-v2": (ctx) => {
      const attrs = ctx.fifo
        ? `\n        .attributes(Map.of(\n            QueueAttributeName.FIFO_QUEUE, "true",\n            QueueAttributeName.CONTENT_BASED_DEDUPLICATION, "true"))`
        : "";
      const mapImport = ctx.fifo ? "\nimport java.util.Map;" : "";
      const enumImport = ctx.fifo
        ? "\nimport software.amazon.awssdk.services.sqs.model.QueueAttributeName;"
        : "";
      return `import software.amazon.awssdk.auth.credentials.*;
import software.amazon.awssdk.regions.Region;
import software.amazon.awssdk.services.sqs.SqsClient;
import software.amazon.awssdk.services.sqs.model.CreateQueueRequest;${enumImport}${mapImport}

import java.net.URI;

SqsClient sqs = SqsClient.builder()
    .endpointOverride(URI.create("${ctx.endpoint}"))
    .region(Region.of("${ctx.region}"))
    .credentialsProvider(StaticCredentialsProvider.create(
        AwsBasicCredentials.create("test", "test")))
    .build();

String url = sqs.createQueue(CreateQueueRequest.builder()
        .queueName("${queueName(ctx)}")${attrs}
        .build())
    .queueUrl();
System.out.println(url);
`;
    },
    cli: (ctx) => {
      const attrs = ctx.fifo
        ? ` \\\n  --attributes FifoQueue=true,ContentBasedDeduplication=true`
        : "";
      return `aws --endpoint-url ${ctx.endpoint} --region ${ctx.region} sqs create-queue \\
  --queue-name ${queueName(ctx)}${attrs}`;
    },
  },
};

const sqsSendMessage: SnippetTopic = {
  id: "sqs-send-message",
  group: "SQS",
  label: "Send message",
  description: "Push a message onto the queue.",
  render: {
    boto3: (ctx) => {
      const fifo = ctx.fifo
        ? `,\n    MessageGroupId="default",\n    MessageDeduplicationId="$(uuid)"`
        : "";
      return `import boto3

sqs = boto3.client(
    "sqs",
    endpoint_url="${ctx.endpoint}",
    region_name="${ctx.region}",
    aws_access_key_id="test",
    aws_secret_access_key="test",
)

sqs.send_message(
    QueueUrl="${queueUrl(ctx)}",
    MessageBody='{"event":"demo.message"}'${fifo},
)
`;
    },
    "js-v3": (ctx) => {
      const fifo = ctx.fifo
        ? `,\n  MessageGroupId: "default",\n  MessageDeduplicationId: crypto.randomUUID()`
        : "";
      return `import { SQSClient, SendMessageCommand } from "@aws-sdk/client-sqs";

const sqs = new SQSClient({
  endpoint: "${ctx.endpoint}",
  region: "${ctx.region}",
  credentials: { accessKeyId: "test", secretAccessKey: "test" },
});

await sqs.send(new SendMessageCommand({
  QueueUrl: "${queueUrl(ctx)}",
  MessageBody: JSON.stringify({ event: "demo.message" })${fifo},
}));
`;
    },
    "java-v2": (ctx) => {
      const fifo = ctx.fifo
        ? `\n        .messageGroupId("default")\n        .messageDeduplicationId(java.util.UUID.randomUUID().toString())`
        : "";
      return `import software.amazon.awssdk.auth.credentials.*;
import software.amazon.awssdk.regions.Region;
import software.amazon.awssdk.services.sqs.SqsClient;
import software.amazon.awssdk.services.sqs.model.SendMessageRequest;

import java.net.URI;

SqsClient sqs = SqsClient.builder()
    .endpointOverride(URI.create("${ctx.endpoint}"))
    .region(Region.of("${ctx.region}"))
    .credentialsProvider(StaticCredentialsProvider.create(
        AwsBasicCredentials.create("test", "test")))
    .build();

sqs.sendMessage(SendMessageRequest.builder()
    .queueUrl("${queueUrl(ctx)}")
    .messageBody("{\\"event\\":\\"demo.message\\"}")${fifo}
    .build());
`;
    },
    cli: (ctx) => {
      const fifo = ctx.fifo
        ? ` \\\n  --message-group-id default --message-deduplication-id $(uuidgen)`
        : "";
      return `aws --endpoint-url ${ctx.endpoint} --region ${ctx.region} sqs send-message \\
  --queue-url ${queueUrl(ctx)} \\
  --message-body '{"event":"demo.message"}'${fifo}`;
    },
  },
};

const sqsReceiveMessage: SnippetTopic = {
  id: "sqs-receive-message",
  group: "SQS",
  label: "Receive message",
  description: "Long-poll the queue and print every received body.",
  render: {
    boto3: (ctx) => `import boto3

sqs = boto3.client(
    "sqs",
    endpoint_url="${ctx.endpoint}",
    region_name="${ctx.region}",
    aws_access_key_id="test",
    aws_secret_access_key="test",
)

resp = sqs.receive_message(
    QueueUrl="${queueUrl(ctx)}",
    MaxNumberOfMessages=10,
    WaitTimeSeconds=20,
    AttributeNames=["All"],
    MessageAttributeNames=["All"],
)

for m in resp.get("Messages", []):
    print(m["Body"])
    sqs.delete_message(
        QueueUrl="${queueUrl(ctx)}",
        ReceiptHandle=m["ReceiptHandle"],
    )
`,
    "js-v3": (ctx) => `import {
  SQSClient,
  ReceiveMessageCommand,
  DeleteMessageCommand,
} from "@aws-sdk/client-sqs";

const sqs = new SQSClient({
  endpoint: "${ctx.endpoint}",
  region: "${ctx.region}",
  credentials: { accessKeyId: "test", secretAccessKey: "test" },
});

const res = await sqs.send(new ReceiveMessageCommand({
  QueueUrl: "${queueUrl(ctx)}",
  MaxNumberOfMessages: 10,
  WaitTimeSeconds: 20,
  AttributeNames: ["All"],
  MessageAttributeNames: ["All"],
}));

for (const m of res.Messages ?? []) {
  console.log(m.Body);
  await sqs.send(new DeleteMessageCommand({
    QueueUrl: "${queueUrl(ctx)}",
    ReceiptHandle: m.ReceiptHandle,
  }));
}
`,
    "java-v2": (ctx) => `import software.amazon.awssdk.auth.credentials.*;
import software.amazon.awssdk.regions.Region;
import software.amazon.awssdk.services.sqs.SqsClient;
import software.amazon.awssdk.services.sqs.model.*;

import java.net.URI;
import java.util.List;

SqsClient sqs = SqsClient.builder()
    .endpointOverride(URI.create("${ctx.endpoint}"))
    .region(Region.of("${ctx.region}"))
    .credentialsProvider(StaticCredentialsProvider.create(
        AwsBasicCredentials.create("test", "test")))
    .build();

List<Message> msgs = sqs.receiveMessage(ReceiveMessageRequest.builder()
        .queueUrl("${queueUrl(ctx)}")
        .maxNumberOfMessages(10)
        .waitTimeSeconds(20)
        .attributeNamesWithStrings("All")
        .messageAttributeNames("All")
        .build())
    .messages();

for (Message m : msgs) {
    System.out.println(m.body());
    sqs.deleteMessage(DeleteMessageRequest.builder()
        .queueUrl("${queueUrl(ctx)}")
        .receiptHandle(m.receiptHandle())
        .build());
}
`,
    cli: (ctx) =>
      `aws --endpoint-url ${ctx.endpoint} --region ${ctx.region} sqs receive-message \\
  --queue-url ${queueUrl(ctx)} \\
  --max-number-of-messages 10 \\
  --wait-time-seconds 20 \\
  --attribute-names All --message-attribute-names All`,
  },
};

// --- EC2 --------------------------------------------------------------------

const ec2RunInstances: SnippetTopic = {
  id: "ec2-run-instances",
  group: "EC2",
  label: "Run instances",
  description: "Launch a new EC2 instance backed by a Docker container.",
  render: {
    boto3: (ctx) => `import boto3

ec2 = boto3.client(
    "ec2",
    endpoint_url="${ctx.endpoint}",
    region_name="${ctx.region}",
    aws_access_key_id="test",
    aws_secret_access_key="test",
)

resp = ec2.run_instances(
    ImageId="${amiId(ctx)}",
    InstanceType="${instanceType(ctx)}",
    MinCount=1,
    MaxCount=1,
)
print(resp["Instances"][0]["InstanceId"])
`,
    "js-v3": (ctx) => `import { EC2Client, RunInstancesCommand } from "@aws-sdk/client-ec2";

const ec2 = new EC2Client({
  endpoint: "${ctx.endpoint}",
  region: "${ctx.region}",
  credentials: { accessKeyId: "test", secretAccessKey: "test" },
});

const res = await ec2.send(new RunInstancesCommand({
  ImageId: "${amiId(ctx)}",
  InstanceType: "${instanceType(ctx)}",
  MinCount: 1,
  MaxCount: 1,
}));
console.log(res.Instances?.[0]?.InstanceId);
`,
    "java-v2": (ctx) => `import software.amazon.awssdk.auth.credentials.*;
import software.amazon.awssdk.regions.Region;
import software.amazon.awssdk.services.ec2.Ec2Client;
import software.amazon.awssdk.services.ec2.model.RunInstancesRequest;

import java.net.URI;

Ec2Client ec2 = Ec2Client.builder()
    .endpointOverride(URI.create("${ctx.endpoint}"))
    .region(Region.of("${ctx.region}"))
    .credentialsProvider(StaticCredentialsProvider.create(
        AwsBasicCredentials.create("test", "test")))
    .build();

String id = ec2.runInstances(RunInstancesRequest.builder()
        .imageId("${amiId(ctx)}")
        .instanceType("${instanceType(ctx)}")
        .minCount(1)
        .maxCount(1)
        .build())
    .instances().get(0).instanceId();
System.out.println(id);
`,
    cli: (ctx) =>
      `aws --endpoint-url ${ctx.endpoint} --region ${ctx.region} ec2 run-instances \\
  --image-id ${amiId(ctx)} \\
  --instance-type ${instanceType(ctx)} \\
  --count 1`,
  },
};

const ec2DescribeInstances: SnippetTopic = {
  id: "ec2-describe-instances",
  group: "EC2",
  label: "Describe instances",
  description: "List running and stopped instances.",
  render: {
    boto3: (ctx) => `import boto3

ec2 = boto3.client(
    "ec2",
    endpoint_url="${ctx.endpoint}",
    region_name="${ctx.region}",
    aws_access_key_id="test",
    aws_secret_access_key="test",
)

resp = ec2.describe_instances()
for r in resp.get("Reservations", []):
    for inst in r.get("Instances", []):
        print(inst["InstanceId"], inst["State"]["Name"])
`,
    "js-v3": (ctx) => `import { EC2Client, DescribeInstancesCommand } from "@aws-sdk/client-ec2";

const ec2 = new EC2Client({
  endpoint: "${ctx.endpoint}",
  region: "${ctx.region}",
  credentials: { accessKeyId: "test", secretAccessKey: "test" },
});

const res = await ec2.send(new DescribeInstancesCommand({}));
for (const r of res.Reservations ?? []) {
  for (const inst of r.Instances ?? []) {
    console.log(inst.InstanceId, inst.State?.Name);
  }
}
`,
    "java-v2": (ctx) => `import software.amazon.awssdk.auth.credentials.*;
import software.amazon.awssdk.regions.Region;
import software.amazon.awssdk.services.ec2.Ec2Client;
import software.amazon.awssdk.services.ec2.model.DescribeInstancesRequest;

import java.net.URI;

Ec2Client ec2 = Ec2Client.builder()
    .endpointOverride(URI.create("${ctx.endpoint}"))
    .region(Region.of("${ctx.region}"))
    .credentialsProvider(StaticCredentialsProvider.create(
        AwsBasicCredentials.create("test", "test")))
    .build();

ec2.describeInstances(DescribeInstancesRequest.builder().build())
    .reservations()
    .forEach(r -> r.instances().forEach(i ->
        System.out.println(i.instanceId() + " " + i.state().name())));
`,
    cli: (ctx) =>
      `aws --endpoint-url ${ctx.endpoint} --region ${ctx.region} ec2 describe-instances`,
  },
};

const ec2TerminateInstances: SnippetTopic = {
  id: "ec2-terminate-instances",
  group: "EC2",
  label: "Terminate instances",
  description: "Shut down and remove one or more instances.",
  render: {
    boto3: (ctx) => `import boto3

ec2 = boto3.client(
    "ec2",
    endpoint_url="${ctx.endpoint}",
    region_name="${ctx.region}",
    aws_access_key_id="test",
    aws_secret_access_key="test",
)

resp = ec2.terminate_instances(InstanceIds=["${instanceId(ctx)}"])
for inst in resp.get("TerminatingInstances", []):
    print(inst["InstanceId"], inst["CurrentState"]["Name"])
`,
    "js-v3": (ctx) => `import { EC2Client, TerminateInstancesCommand } from "@aws-sdk/client-ec2";

const ec2 = new EC2Client({
  endpoint: "${ctx.endpoint}",
  region: "${ctx.region}",
  credentials: { accessKeyId: "test", secretAccessKey: "test" },
});

const res = await ec2.send(new TerminateInstancesCommand({
  InstanceIds: ["${instanceId(ctx)}"],
}));
for (const inst of res.TerminatingInstances ?? []) {
  console.log(inst.InstanceId, inst.CurrentState?.Name);
}
`,
    "java-v2": (ctx) => `import software.amazon.awssdk.auth.credentials.*;
import software.amazon.awssdk.regions.Region;
import software.amazon.awssdk.services.ec2.Ec2Client;
import software.amazon.awssdk.services.ec2.model.TerminateInstancesRequest;

import java.net.URI;
import java.util.Collections;

Ec2Client ec2 = Ec2Client.builder()
    .endpointOverride(URI.create("${ctx.endpoint}"))
    .region(Region.of("${ctx.region}"))
    .credentialsProvider(StaticCredentialsProvider.create(
        AwsBasicCredentials.create("test", "test")))
    .build();

ec2.terminateInstances(TerminateInstancesRequest.builder()
        .instanceIds("${instanceId(ctx)}")
        .build())
    .terminatingInstances()
    .forEach(i -> System.out.println(i.instanceId() + " " + i.currentState().name()));
`,
    cli: (ctx) =>
      `aws --endpoint-url ${ctx.endpoint} --region ${ctx.region} ec2 terminate-instances \\
  --instance-ids ${instanceId(ctx)}`,
  },
};


// --- EC2 (VPC + Security Groups) -------------------------------------------

const vpcList: SnippetTopic = {
  id: "vpc-list",
  group: "EC2",
  label: "List VPCs",
  description: "Show every VPC in this region — Floci provisions vpc-default lazily.",
  render: {
    boto3: (ctx) => `import boto3

ec2 = boto3.client(
    "ec2",
    endpoint_url="${ctx.endpoint}",
    region_name="${ctx.region}",
    aws_access_key_id="test",
    aws_secret_access_key="test",
)

for v in ec2.describe_vpcs()["Vpcs"]:
    print(v["VpcId"], v["CidrBlock"], "default" if v["IsDefault"] else "")
`,
    "js-v3": (ctx) => `import { EC2Client, DescribeVpcsCommand } from "@aws-sdk/client-ec2";

const ec2 = new EC2Client({
  endpoint: "${ctx.endpoint}",
  region: "${ctx.region}",
  credentials: { accessKeyId: "test", secretAccessKey: "test" },
});

const res = await ec2.send(new DescribeVpcsCommand({}));
res.Vpcs?.forEach((v) =>
  console.log(v.VpcId, v.CidrBlock, v.IsDefault ? "default" : ""),
);
`,
    "java-v2": (ctx) => `import software.amazon.awssdk.auth.credentials.*;
import software.amazon.awssdk.regions.Region;
import software.amazon.awssdk.services.ec2.Ec2Client;

import java.net.URI;

Ec2Client ec2 = Ec2Client.builder()
    .endpointOverride(URI.create("${ctx.endpoint}"))
    .region(Region.of("${ctx.region}"))
    .credentialsProvider(StaticCredentialsProvider.create(
        AwsBasicCredentials.create("test", "test")))
    .build();

ec2.describeVpcs().vpcs().forEach(v ->
    System.out.println(v.vpcId() + " " + v.cidrBlock() + (v.isDefault() ? " default" : "")));
`,
    cli: (ctx) =>
      `aws --endpoint-url ${ctx.endpoint} --region ${ctx.region} ec2 describe-vpcs`,
  },
};

const vpcCreate: SnippetTopic = {
  id: "vpc-create",
  group: "EC2",
  label: "Create VPC",
  description: "Provision a new VPC with the given IPv4 CIDR block.",
  render: {
    boto3: (ctx) => `import boto3

ec2 = boto3.client(
    "ec2",
    endpoint_url="${ctx.endpoint}",
    region_name="${ctx.region}",
    aws_access_key_id="test",
    aws_secret_access_key="test",
)

resp = ec2.create_vpc(CidrBlock="${vpcCidr(ctx)}")
print(resp["Vpc"]["VpcId"])
`,
    "js-v3": (ctx) => `import { EC2Client, CreateVpcCommand } from "@aws-sdk/client-ec2";

const ec2 = new EC2Client({
  endpoint: "${ctx.endpoint}",
  region: "${ctx.region}",
  credentials: { accessKeyId: "test", secretAccessKey: "test" },
});

const res = await ec2.send(new CreateVpcCommand({ CidrBlock: "${vpcCidr(ctx)}" }));
console.log(res.Vpc?.VpcId);
`,
    "java-v2": (ctx) => `import software.amazon.awssdk.auth.credentials.*;
import software.amazon.awssdk.regions.Region;
import software.amazon.awssdk.services.ec2.Ec2Client;
import software.amazon.awssdk.services.ec2.model.CreateVpcRequest;

import java.net.URI;

Ec2Client ec2 = Ec2Client.builder()
    .endpointOverride(URI.create("${ctx.endpoint}"))
    .region(Region.of("${ctx.region}"))
    .credentialsProvider(StaticCredentialsProvider.create(
        AwsBasicCredentials.create("test", "test")))
    .build();

String id = ec2.createVpc(CreateVpcRequest.builder()
        .cidrBlock("${vpcCidr(ctx)}")
        .build())
    .vpc()
    .vpcId();
System.out.println(id);
`,
    cli: (ctx) =>
      `aws --endpoint-url ${ctx.endpoint} --region ${ctx.region} ec2 create-vpc \\
  --cidr-block ${vpcCidr(ctx)}`,
  },
};

const subnetCreate: SnippetTopic = {
  id: "subnet-create",
  group: "EC2",
  label: "Create subnet",
  description: "Carve address space inside an existing VPC and pin it to an AZ.",
  render: {
    boto3: (ctx) => `import boto3

ec2 = boto3.client(
    "ec2",
    endpoint_url="${ctx.endpoint}",
    region_name="${ctx.region}",
    aws_access_key_id="test",
    aws_secret_access_key="test",
)

resp = ec2.create_subnet(
    VpcId="${vpcIdOrPlaceholder(ctx)}",
    CidrBlock="${subnetCidr(ctx)}",
    AvailabilityZone="${az(ctx)}",
)
print(resp["Subnet"]["SubnetId"])
`,
    "js-v3": (ctx) => `import { EC2Client, CreateSubnetCommand } from "@aws-sdk/client-ec2";

const ec2 = new EC2Client({
  endpoint: "${ctx.endpoint}",
  region: "${ctx.region}",
  credentials: { accessKeyId: "test", secretAccessKey: "test" },
});

const res = await ec2.send(new CreateSubnetCommand({
  VpcId: "${vpcIdOrPlaceholder(ctx)}",
  CidrBlock: "${subnetCidr(ctx)}",
  AvailabilityZone: "${az(ctx)}",
}));
console.log(res.Subnet?.SubnetId);
`,
    "java-v2": (ctx) => `import software.amazon.awssdk.auth.credentials.*;
import software.amazon.awssdk.regions.Region;
import software.amazon.awssdk.services.ec2.Ec2Client;
import software.amazon.awssdk.services.ec2.model.CreateSubnetRequest;

import java.net.URI;

Ec2Client ec2 = Ec2Client.builder()
    .endpointOverride(URI.create("${ctx.endpoint}"))
    .region(Region.of("${ctx.region}"))
    .credentialsProvider(StaticCredentialsProvider.create(
        AwsBasicCredentials.create("test", "test")))
    .build();

String id = ec2.createSubnet(CreateSubnetRequest.builder()
        .vpcId("${vpcIdOrPlaceholder(ctx)}")
        .cidrBlock("${subnetCidr(ctx)}")
        .availabilityZone("${az(ctx)}")
        .build())
    .subnet()
    .subnetId();
System.out.println(id);
`,
    cli: (ctx) =>
      `aws --endpoint-url ${ctx.endpoint} --region ${ctx.region} ec2 create-subnet \\
  --vpc-id ${vpcIdOrPlaceholder(ctx)} \\
  --cidr-block ${subnetCidr(ctx)} \\
  --availability-zone ${az(ctx)}`,
  },
};

const sgList: SnippetTopic = {
  id: "sg-list",
  group: "EC2",
  label: "List security groups",
  description: "Show every security group, including rule counts per group.",
  render: {
    boto3: (ctx) => `import boto3

ec2 = boto3.client(
    "ec2",
    endpoint_url="${ctx.endpoint}",
    region_name="${ctx.region}",
    aws_access_key_id="test",
    aws_secret_access_key="test",
)

for g in ec2.describe_security_groups()["SecurityGroups"]:
    print(g["GroupId"], g["GroupName"], g["VpcId"])
`,
    "js-v3": (ctx) => `import { EC2Client, DescribeSecurityGroupsCommand } from "@aws-sdk/client-ec2";

const ec2 = new EC2Client({
  endpoint: "${ctx.endpoint}",
  region: "${ctx.region}",
  credentials: { accessKeyId: "test", secretAccessKey: "test" },
});

const res = await ec2.send(new DescribeSecurityGroupsCommand({}));
res.SecurityGroups?.forEach((g) =>
  console.log(g.GroupId, g.GroupName, g.VpcId),
);
`,
    "java-v2": (ctx) => `import software.amazon.awssdk.auth.credentials.*;
import software.amazon.awssdk.regions.Region;
import software.amazon.awssdk.services.ec2.Ec2Client;

import java.net.URI;

Ec2Client ec2 = Ec2Client.builder()
    .endpointOverride(URI.create("${ctx.endpoint}"))
    .region(Region.of("${ctx.region}"))
    .credentialsProvider(StaticCredentialsProvider.create(
        AwsBasicCredentials.create("test", "test")))
    .build();

ec2.describeSecurityGroups().securityGroups().forEach(g ->
    System.out.println(g.groupId() + " " + g.groupName() + " " + g.vpcId()));
`,
    cli: (ctx) =>
      `aws --endpoint-url ${ctx.endpoint} --region ${ctx.region} ec2 describe-security-groups`,
  },
};

const sgAuthorizeIngress: SnippetTopic = {
  id: "sg-authorize-ingress",
  group: "EC2",
  label: "Add inbound rule",
  description:
    "Authorize an inbound rule on a security group. Floci stores the rule but does not enforce it at the network level.",
  render: {
    boto3: (ctx) => `import boto3

ec2 = boto3.client(
    "ec2",
    endpoint_url="${ctx.endpoint}",
    region_name="${ctx.region}",
    aws_access_key_id="test",
    aws_secret_access_key="test",
)

ec2.authorize_security_group_ingress(
    GroupId="${sgId(ctx)}",
    IpPermissions=[
        {
            "IpProtocol": "tcp",
            "FromPort": 443,
            "ToPort": 443,
            "IpRanges": [{"CidrIp": "0.0.0.0/0", "Description": "HTTPS from anywhere"}],
        }
    ],
)
`,
    "js-v3": (ctx) => `import {
  EC2Client,
  AuthorizeSecurityGroupIngressCommand,
} from "@aws-sdk/client-ec2";

const ec2 = new EC2Client({
  endpoint: "${ctx.endpoint}",
  region: "${ctx.region}",
  credentials: { accessKeyId: "test", secretAccessKey: "test" },
});

await ec2.send(new AuthorizeSecurityGroupIngressCommand({
  GroupId: "${sgId(ctx)}",
  IpPermissions: [
    {
      IpProtocol: "tcp",
      FromPort: 443,
      ToPort: 443,
      IpRanges: [{ CidrIp: "0.0.0.0/0", Description: "HTTPS from anywhere" }],
    },
  ],
}));
`,
    "java-v2": (ctx) => `import software.amazon.awssdk.auth.credentials.*;
import software.amazon.awssdk.regions.Region;
import software.amazon.awssdk.services.ec2.Ec2Client;
import software.amazon.awssdk.services.ec2.model.*;

import java.net.URI;
import java.util.List;

Ec2Client ec2 = Ec2Client.builder()
    .endpointOverride(URI.create("${ctx.endpoint}"))
    .region(Region.of("${ctx.region}"))
    .credentialsProvider(StaticCredentialsProvider.create(
        AwsBasicCredentials.create("test", "test")))
    .build();

ec2.authorizeSecurityGroupIngress(AuthorizeSecurityGroupIngressRequest.builder()
    .groupId("${sgId(ctx)}")
    .ipPermissions(IpPermission.builder()
        .ipProtocol("tcp")
        .fromPort(443)
        .toPort(443)
        .ipRanges(IpRange.builder()
            .cidrIp("0.0.0.0/0")
            .description("HTTPS from anywhere")
            .build())
        .build())
    .build());
`,
    cli: (ctx) =>
      `aws --endpoint-url ${ctx.endpoint} --region ${ctx.region} ec2 authorize-security-group-ingress \\
  --group-id ${sgId(ctx)} \\
  --ip-permissions IpProtocol=tcp,FromPort=443,ToPort=443,IpRanges='[{CidrIp=0.0.0.0/0,Description="HTTPS from anywhere"}]'

# Group name for reference: ${sgName(ctx)}`,
  },
};


const routeTableCreate: SnippetTopic = {
  id: "route-table-create",
  group: "EC2",
  label: "Create route table",
  description: "Create a custom route table inside an existing VPC.",
  render: {
    boto3: (ctx) => `import boto3

ec2 = boto3.client(
    "ec2",
    endpoint_url="${ctx.endpoint}",
    region_name="${ctx.region}",
    aws_access_key_id="test",
    aws_secret_access_key="test",
)

resp = ec2.create_route_table(VpcId="${vpcIdOrPlaceholder(ctx)}")
print(resp["RouteTable"]["RouteTableId"])
`,
    "js-v3": (ctx) => `import { EC2Client, CreateRouteTableCommand } from "@aws-sdk/client-ec2";

const ec2 = new EC2Client({
  endpoint: "${ctx.endpoint}",
  region: "${ctx.region}",
  credentials: { accessKeyId: "test", secretAccessKey: "test" },
});

const res = await ec2.send(new CreateRouteTableCommand({
  VpcId: "${vpcIdOrPlaceholder(ctx)}",
}));
console.log(res.RouteTable?.RouteTableId);
`,
    "java-v2": (ctx) => `import software.amazon.awssdk.auth.credentials.*;
import software.amazon.awssdk.regions.Region;
import software.amazon.awssdk.services.ec2.Ec2Client;
import software.amazon.awssdk.services.ec2.model.CreateRouteTableRequest;

import java.net.URI;

Ec2Client ec2 = Ec2Client.builder()
    .endpointOverride(URI.create("${ctx.endpoint}"))
    .region(Region.of("${ctx.region}"))
    .credentialsProvider(StaticCredentialsProvider.create(
        AwsBasicCredentials.create("test", "test")))
    .build();

String id = ec2.createRouteTable(CreateRouteTableRequest.builder()
        .vpcId("${vpcIdOrPlaceholder(ctx)}")
        .build())
    .routeTable()
    .routeTableId();
System.out.println(id);
`,
    cli: (ctx) =>
      `aws --endpoint-url ${ctx.endpoint} --region ${ctx.region} ec2 create-route-table \\
  --vpc-id ${vpcIdOrPlaceholder(ctx)}`,
  },
};

const routeCreate: SnippetTopic = {
  id: "route-create",
  group: "EC2",
  label: "Create route",
  description: "Add a route — the 0.0.0.0/0 → IGW example is the 'make subnet public' recipe.",
  render: {
    boto3: (ctx) => `import boto3

ec2 = boto3.client(
    "ec2",
    endpoint_url="${ctx.endpoint}",
    region_name="${ctx.region}",
    aws_access_key_id="test",
    aws_secret_access_key="test",
)

ec2.create_route(
    RouteTableId="${rtId(ctx)}",
    DestinationCidrBlock="${routeDest(ctx)}",
    GatewayId="${routeTarget(ctx).kind === "igw" ? routeTarget(ctx).id : "igw-xxxxxxxx"}",
)
print("Route created")
`,
    "js-v3": (ctx) => `import { EC2Client, CreateRouteCommand } from "@aws-sdk/client-ec2";

const ec2 = new EC2Client({
  endpoint: "${ctx.endpoint}",
  region: "${ctx.region}",
  credentials: { accessKeyId: "test", secretAccessKey: "test" },
});

await ec2.send(new CreateRouteCommand({
  RouteTableId: "${rtId(ctx)}",
  DestinationCidrBlock: "${routeDest(ctx)}",
  GatewayId: "${routeTarget(ctx).kind === "igw" ? routeTarget(ctx).id : "igw-xxxxxxxx"}",
}));
console.log("Route created");
`,
    "java-v2": (ctx) => `import software.amazon.awssdk.auth.credentials.*;
import software.amazon.awssdk.regions.Region;
import software.amazon.awssdk.services.ec2.Ec2Client;
import software.amazon.awssdk.services.ec2.model.CreateRouteRequest;

import java.net.URI;

Ec2Client ec2 = Ec2Client.builder()
    .endpointOverride(URI.create("${ctx.endpoint}"))
    .region(Region.of("${ctx.region}"))
    .credentialsProvider(StaticCredentialsProvider.create(
        AwsBasicCredentials.create("test", "test")))
    .build();

ec2.createRoute(CreateRouteRequest.builder()
    .routeTableId("${rtId(ctx)}")
    .destinationCidrBlock("${routeDest(ctx)}")
    .gatewayId("${routeTarget(ctx).kind === "igw" ? routeTarget(ctx).id : "igw-xxxxxxxx"}")
    .build());
System.out.println("Route created");
`,
    cli: (ctx) => {
    const t = routeTarget(ctx);
    const targetFlag = t.kind === "igw" ? `--gateway-id ${t.id}` : t.kind === "instance" ? `--instance-id ${t.id}` : `--network-interface-id ${t.id}`;
    return `aws --endpoint-url ${ctx.endpoint} --region ${ctx.region} ec2 create-route \\
  --route-table-id ${rtId(ctx)} \\
  --destination-cidr-block ${routeDest(ctx)} \\
  ${targetFlag}`;
  },
  },
};

const routeTableAssociate: SnippetTopic = {
  id: "route-table-associate",
  group: "EC2",
  label: "Associate subnet",
  description: "Bind a subnet to a custom route table — it stops falling through to the Main table.",
  render: {
    boto3: (ctx) => `import boto3

ec2 = boto3.client(
    "ec2",
    endpoint_url="${ctx.endpoint}",
    region_name="${ctx.region}",
    aws_access_key_id="test",
    aws_secret_access_key="test",
)

resp = ec2.associate_route_table(
    RouteTableId="${rtId(ctx)}",
    SubnetId="${subnetIdOrPlaceholder(ctx)}",
)
print(resp["AssociationId"])
`,
    "js-v3": (ctx) => `import { EC2Client, AssociateRouteTableCommand } from "@aws-sdk/client-ec2";

const ec2 = new EC2Client({
  endpoint: "${ctx.endpoint}",
  region: "${ctx.region}",
  credentials: { accessKeyId: "test", secretAccessKey: "test" },
});

const res = await ec2.send(new AssociateRouteTableCommand({
  RouteTableId: "${rtId(ctx)}",
  SubnetId: "${subnetIdOrPlaceholder(ctx)}",
}));
console.log(res.AssociationId);
`,
    "java-v2": (ctx) => `import software.amazon.awssdk.auth.credentials.*;
import software.amazon.awssdk.regions.Region;
import software.amazon.awssdk.services.ec2.Ec2Client;
import software.amazon.awssdk.services.ec2.model.AssociateRouteTableRequest;

import java.net.URI;

Ec2Client ec2 = Ec2Client.builder()
    .endpointOverride(URI.create("${ctx.endpoint}"))
    .region(Region.of("${ctx.region}"))
    .credentialsProvider(StaticCredentialsProvider.create(
        AwsBasicCredentials.create("test", "test")))
    .build();

String assocId = ec2.associateRouteTable(AssociateRouteTableRequest.builder()
        .routeTableId("${rtId(ctx)}")
        .subnetId("${subnetIdOrPlaceholder(ctx)}")
        .build())
    .associationId();
System.out.println(assocId);
`,
    cli: (ctx) =>
      `aws --endpoint-url ${ctx.endpoint} --region ${ctx.region} ec2 associate-route-table \\
  --route-table-id ${rtId(ctx)} \\
  --subnet-id ${subnetIdOrPlaceholder(ctx)}`,
  },
};

const igwCreate: SnippetTopic = {
  id: "igw-create",
  group: "EC2",
  label: "Create + attach IGW",
  description: "Create an internet gateway and attach it to a VPC in one shot.",
  render: {
    boto3: (ctx) => `import boto3

ec2 = boto3.client(
    "ec2",
    endpoint_url="${ctx.endpoint}",
    region_name="${ctx.region}",
    aws_access_key_id="test",
    aws_secret_access_key="test",
)

igw = ec2.create_internet_gateway()
igw_id = igw["InternetGateway"]["InternetGatewayId"]
ec2.attach_internet_gateway(InternetGatewayId=igw_id, VpcId="${vpcIdOrPlaceholder(ctx)}")
print(igw_id)
`,
    "js-v3": (ctx) => `import { EC2Client, CreateInternetGatewayCommand, AttachInternetGatewayCommand } from "@aws-sdk/client-ec2";

const ec2 = new EC2Client({
  endpoint: "${ctx.endpoint}",
  region: "${ctx.region}",
  credentials: { accessKeyId: "test", secretAccessKey: "test" },
});

const igw = await ec2.send(new CreateInternetGatewayCommand({}));
const igwId = igw.InternetGateway?.InternetGatewayId!;
await ec2.send(new AttachInternetGatewayCommand({
  InternetGatewayId: igwId,
  VpcId: "${vpcIdOrPlaceholder(ctx)}",
}));
console.log(igwId);
`,
    "java-v2": (ctx) => `import software.amazon.awssdk.auth.credentials.*;
import software.amazon.awssdk.regions.Region;
import software.amazon.awssdk.services.ec2.Ec2Client;
import software.amazon.awssdk.services.ec2.model.*;

import java.net.URI;

Ec2Client ec2 = Ec2Client.builder()
    .endpointOverride(URI.create("${ctx.endpoint}"))
    .region(Region.of("${ctx.region}"))
    .credentialsProvider(StaticCredentialsProvider.create(
        AwsBasicCredentials.create("test", "test")))
    .build();

String igwId = ec2.createInternetGateway(CreateInternetGatewayRequest.builder().build())
    .internetGateway().internetGatewayId();
ec2.attachInternetGateway(AttachInternetGatewayRequest.builder()
    .internetGatewayId(igwId)
    .vpcId("${vpcIdOrPlaceholder(ctx)}")
    .build());
System.out.println(igwId);
`,
    cli: (ctx) =>
      `IGW_ID=$(aws --endpoint-url ${ctx.endpoint} --region ${ctx.region} ec2 create-internet-gridway \\
  --query 'InternetGateway.InternetGatewayId' --output text) && \\
aws --endpoint-url ${ctx.endpoint} --region ${ctx.region} ec2 attach-internet-gateway \\
  --internet-gateway-id $IGW_ID \\
  --vpc-id ${vpcIdOrPlaceholder(ctx)}`,
  },
};

const igwAttach: SnippetTopic = {
  id: "igw-attach",
  group: "EC2",
  label: "Attach IGW",
  description: "Attach an existing internet gateway to a VPC (standalone).",
  render: {
    boto3: (ctx) => `import boto3

ec2 = boto3.client(
    "ec2",
    endpoint_url="${ctx.endpoint}",
    region_name="${ctx.region}",
    aws_access_key_id="test",
    aws_secret_access_key="test",
)

ec2.attach_internet_gateway(
    InternetGatewayId="${igwId(ctx)}",
    VpcId="${vpcIdOrPlaceholder(ctx)}",
)
print("Attached")
`,
    "js-v3": (ctx) => `import { EC2Client, AttachInternetGatewayCommand } from "@aws-sdk/client-ec2";

const ec2 = new EC2Client({
  endpoint: "${ctx.endpoint}",
  region: "${ctx.region}",
  credentials: { accessKeyId: "test", secretAccessKey: "test" },
});

await ec2.send(new AttachInternetGatewayCommand({
  InternetGatewayId: "${igwId(ctx)}",
  VpcId: "${vpcIdOrPlaceholder(ctx)}",
}));
console.log("Attached");
`,
    "java-v2": (ctx) => `import software.amazon.awssdk.auth.credentials.*;
import software.amazon.awssdk.regions.Region;
import software.amazon.awssdk.services.ec2.Ec2Client;
import software.amazon.awssdk.services.ec2.model.AttachInternetGatewayRequest;

import java.net.URI;

Ec2Client ec2 = Ec2Client.builder()
    .endpointOverride(URI.create("${ctx.endpoint}"))
    .region(Region.of("${ctx.region}"))
    .credentialsProvider(StaticCredentialsProvider.create(
        AwsBasicCredentials.create("test", "test")))
    .build();

ec2.attachInternetGateway(AttachInternetGatewayRequest.builder()
    .internetGatewayId("${igwId(ctx)}")
    .vpcId("${vpcIdOrPlaceholder(ctx)}")
    .build());
System.out.println("Attached");
`,
    cli: (ctx) =>
      `aws --endpoint-url ${ctx.endpoint} --region ${ctx.region} ec2 attach-internet-gateway \\
  --internet-gateway-id ${igwId(ctx)} \\
  --vpc-id ${vpcIdOrPlaceholder(ctx)}`,
  },
};

export const SNIPPET_TOPICS: SnippetTopic[] = [
  s3ListBuckets,
  s3ListObjects,
  s3PutObject,
  sqsCreateQueue,
  sqsSendMessage,
  sqsReceiveMessage,
  ec2RunInstances,
  ec2DescribeInstances,
  ec2TerminateInstances,
  vpcList,
  vpcCreate,
  subnetCreate,
  sgList,
  sgAuthorizeIngress,
  routeTableCreate,
  routeCreate,
  routeTableAssociate,
  igwCreate,
  igwAttach,
];

export function getSnippetTopic(id: string): SnippetTopic | undefined {
  return SNIPPET_TOPICS.find((t) => t.id === id);
}
