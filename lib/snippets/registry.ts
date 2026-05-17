import type { SnippetContext, SnippetTopic } from "./types";

const bucket = (ctx: SnippetContext) => ctx.bucket ?? "my-bucket";
const prefix = (ctx: SnippetContext) => ctx.prefix ?? "";
const keyOrDefault = (ctx: SnippetContext) =>
  ctx.objectKey ?? `${prefix(ctx)}file.txt`;
const queueName = (ctx: SnippetContext) => ctx.queueName ?? "my-queue";
const queueUrl = (ctx: SnippetContext) =>
  ctx.queueUrl ?? `${ctx.endpoint}/000000000000/${queueName(ctx)}`;

const instanceId = (ctx: SnippetContext) => ctx.instanceId ?? "i-1234567890abcdef0";
const amiId = (ctx: SnippetContext) => ctx.amiId ?? "ami-amazonlinux2023";
const instanceType = (ctx: SnippetContext) => ctx.instanceType ?? "t2.micro";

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
];

export function getSnippetTopic(id: string): SnippetTopic | undefined {
  return SNIPPET_TOPICS.find((t) => t.id === id);
}
