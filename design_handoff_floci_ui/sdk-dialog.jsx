// sdk-dialog.jsx — "Get SDK snippet" tabbed modal.
// Tabs: boto3, AWS SDK v3 JS, AWS SDK v2 Java, AWS CLI.
// Each snippet is pre-populated with the current resource + Floci endpoint.

const __SDK_CSS = `
  .fci-sdk { display:flex; flex-direction:column; min-height: 420px; }
  .fci-sdk-hd { padding: 16px 18px 12px; display:flex; align-items:flex-start; gap:10px; }
  .fci-sdk-hd .icon-pill { width:34px; height:34px; border-radius:8px; flex-shrink:0;
    background: var(--accent-soft); color: var(--accent-text);
    display:flex; align-items:center; justify-content:center; border:1px solid var(--accent-soft-border); }
  .fci-sdk-hd h2 { font: 600 16px/1.2 "Geist"; letter-spacing:-.01em; margin: 1px 0 2px; color: var(--text); }
  .fci-sdk-hd p  { font: 12.5px/1.4 "Geist"; color: var(--text-muted); margin: 0; }
  .fci-sdk-hd .close { margin-left:auto; }

  .fci-sdk-resource { padding: 0 18px 12px; display:flex; align-items:center; gap:10px; flex-wrap:wrap; }
  .fci-sdk-resource-pill { display:inline-flex; align-items:center; gap:8px; height:28px; padding: 0 10px;
    background: var(--surface-2); border:1px solid var(--border-soft); border-radius:7px;
    font: 500 12px/1 "JetBrains Mono", ui-monospace, monospace; color: var(--text); }
  .fci-sdk-resource-pill .label { font-family: "Geist"; font-weight: 500; color: var(--text-muted); border-right:1px solid var(--border); padding-right: 8px; }

  .fci-sdk-tabs { display:flex; gap:2px; padding: 0 18px; border-bottom:1px solid var(--border-soft); }
  .fci-sdk-tab { position:relative; padding: 10px 12px; font: 500 13px/1 "Geist"; color: var(--text-muted);
    cursor:default; border-bottom: 2px solid transparent; margin-bottom: -1px; transition: color .12s, border-color .12s; }
  .fci-sdk-tab:hover { color: var(--text-1); }
  .fci-sdk-tab[data-active="1"] { color: var(--accent-text); border-bottom-color: var(--accent); }
  .fci-sdk-tab .lang-tag { font-family:"JetBrains Mono"; font-size:10.5px; color: var(--text-faint); margin-left:6px; }

  .fci-sdk-body { flex:1; padding: 12px 18px 16px; overflow-y:auto; }
  .fci-sdk-code { position:relative; background: var(--bg-sunken); border:1px solid var(--border-soft);
    border-radius: 10px; padding: 14px 14px; }
  .fci-sdk-code pre { margin:0; font: 12.5px/1.6 "JetBrains Mono", ui-monospace, monospace; color: var(--text-1);
    white-space: pre; overflow-x:auto; }
  .fci-sdk-code .copy { position:absolute; top:8px; right:8px; }

  .fci-sdk-foot { padding: 12px 18px; border-top:1px solid var(--border-soft); display:flex; align-items:center; justify-content:space-between; gap:10px; }
  .fci-sdk-foot .left { font-size:11.5px; color: var(--text-muted); display:flex; align-items:center; gap:6px; }
  .fci-sdk-foot .left a { color: var(--accent-text); display:inline-flex; align-items:center; gap:4px; }

  /* code highlighting via tokens */
  .tk-kw { color: oklch(0.66 0.13 290); }
  .tk-str { color: oklch(0.6 0.13 145); }
  .tk-com { color: var(--text-faint); font-style: italic; }
  .tk-num { color: oklch(0.68 0.13 65); }
  .tk-fn  { color: oklch(0.68 0.12 230); }
  [data-theme="dark"] .tk-kw { color: oklch(0.78 0.13 290); }
  [data-theme="dark"] .tk-str { color: oklch(0.78 0.13 145); }
  [data-theme="dark"] .tk-fn  { color: oklch(0.78 0.12 230); }
  [data-theme="dark"] .tk-num { color: oklch(0.82 0.13 65); }
`;

// Naive tokenizer — fast, no full lexer required for syntactic vibe.
function highlight(code, lang) {
  const t = (s, cls) => `<span class="${cls}">${s}</span>`;
  // Escape HTML
  let out = code.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  if (lang === 'python') {
    out = out.replace(/(#[^\n]*)/g, (m) => t(m, 'tk-com'));
    out = out.replace(/(".*?"|'.*?')/g, (m) => t(m, 'tk-str'));
    out = out.replace(/\b(import|from|as|def|return|with|in|for|if|else|None|True|False)\b/g, (m) => t(m, 'tk-kw'));
    out = out.replace(/\b(\d+)\b/g, (m) => t(m, 'tk-num'));
  } else if (lang === 'js') {
    out = out.replace(/(\/\/[^\n]*)/g, (m) => t(m, 'tk-com'));
    out = out.replace(/(".*?"|'.*?'|`[^`]*`)/g, (m) => t(m, 'tk-str'));
    out = out.replace(/\b(import|from|const|let|var|new|async|await|return|export|default|function|if|else|true|false|null)\b/g, (m) => t(m, 'tk-kw'));
    out = out.replace(/\b(\d+)\b/g, (m) => t(m, 'tk-num'));
  } else if (lang === 'java') {
    out = out.replace(/(\/\/[^\n]*)/g, (m) => t(m, 'tk-com'));
    out = out.replace(/(".*?")/g, (m) => t(m, 'tk-str'));
    out = out.replace(/\b(import|package|public|private|class|static|void|final|return|new|true|false|null|var)\b/g, (m) => t(m, 'tk-kw'));
    out = out.replace(/\b(\d+)\b/g, (m) => t(m, 'tk-num'));
  } else if (lang === 'shell') {
    out = out.replace(/(#[^\n]*)/g, (m) => t(m, 'tk-com'));
    out = out.replace(/("[^"\n]*")/g, (m) => t(m, 'tk-str'));
    out = out.replace(/(--?[a-z][a-z0-9-]*)/gi, (m) => t(m, 'tk-fn'));
    out = out.replace(/^(\$\s)/gm, (m) => t(m, 'tk-com'));
  }
  return out;
}

function getSnippets({ kind, endpoint, region, bucket, key, queue }) {
  // S3 bucket samples
  if (kind === 's3-bucket') {
    return {
      python: `import boto3

s3 = boto3.client(
    "s3",
    endpoint_url="${endpoint}",
    region_name="${region}",
    aws_access_key_id="floci",
    aws_secret_access_key="floci",
)

# List objects in your bucket
resp = s3.list_objects_v2(Bucket="${bucket}")
for obj in resp.get("Contents", []):
    print(obj["Key"], obj["Size"])`,
      js: `import { S3Client, ListObjectsV2Command } from "@aws-sdk/client-s3";

const s3 = new S3Client({
  endpoint: "${endpoint}",
  region: "${region}",
  forcePathStyle: true,
  credentials: { accessKeyId: "floci", secretAccessKey: "floci" },
});

const { Contents } = await s3.send(new ListObjectsV2Command({
  Bucket: "${bucket}",
}));

console.log(Contents);`,
      java: `import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.regions.Region;
import software.amazon.awssdk.auth.credentials.*;
import java.net.URI;

S3Client s3 = S3Client.builder()
    .endpointOverride(URI.create("${endpoint}"))
    .region(Region.${region.replace(/-/g, '_').toUpperCase()})
    .credentialsProvider(StaticCredentialsProvider.create(
        AwsBasicCredentials.create("floci", "floci")))
    .forcePathStyle(true)
    .build();

s3.listObjectsV2(b -> b.bucket("${bucket}"))
   .contents().forEach(o ->
       System.out.println(o.key() + " " + o.size()));`,
      shell: `# List objects in ${bucket}
$ aws --endpoint-url ${endpoint} \\
      --region ${region} \\
      s3api list-objects-v2 \\
      --bucket ${bucket}

# Upload a file
$ aws --endpoint-url ${endpoint} \\
      s3 cp ./logo.png s3://${bucket}/logo.png`,
    };
  }
  // SQS queue
  if (kind === 'sqs-queue') {
    return {
      python: `import boto3, json

sqs = boto3.client(
    "sqs",
    endpoint_url="${endpoint}",
    region_name="${region}",
    aws_access_key_id="floci",
    aws_secret_access_key="floci",
)

queue_url = "${endpoint}/000000000000/${queue || 'my-queue'}"

sqs.send_message(
    QueueUrl=queue_url,
    MessageBody=json.dumps({"event": "order.placed", "id": "ord_123"}),
)`,
      js: `import { SQSClient, SendMessageCommand } from "@aws-sdk/client-sqs";

const sqs = new SQSClient({
  endpoint: "${endpoint}",
  region: "${region}",
  credentials: { accessKeyId: "floci", secretAccessKey: "floci" },
});

await sqs.send(new SendMessageCommand({
  QueueUrl: "${endpoint}/000000000000/${queue || 'my-queue'}",
  MessageBody: JSON.stringify({ event: "order.placed", id: "ord_123" }),
}));`,
      java: `SqsClient sqs = SqsClient.builder()
    .endpointOverride(URI.create("${endpoint}"))
    .region(Region.${region.replace(/-/g, '_').toUpperCase()})
    .credentialsProvider(StaticCredentialsProvider.create(
        AwsBasicCredentials.create("floci", "floci")))
    .build();

sqs.sendMessage(b -> b
    .queueUrl("${endpoint}/000000000000/${queue || 'my-queue'}")
    .messageBody("{\\"event\\":\\"order.placed\\"}"));`,
      shell: `# Send a message to ${queue || 'my-queue'}
$ aws --endpoint-url ${endpoint} \\
      sqs send-message \\
      --queue-url ${endpoint}/000000000000/${queue || 'my-queue'} \\
      --message-body '{"event":"order.placed"}'`,
    };
  }
  // Default: endpoint usage
  return {
    python: `import boto3

# Point any AWS client at Floci with endpoint_url
s3 = boto3.client(
    "s3",
    endpoint_url="${endpoint}",
    region_name="${region}",
    aws_access_key_id="floci",
    aws_secret_access_key="floci",
)

print(s3.list_buckets()["Buckets"])`,
    js: `import { S3Client, ListBucketsCommand } from "@aws-sdk/client-s3";

const s3 = new S3Client({
  endpoint: "${endpoint}",
  region: "${region}",
  forcePathStyle: true,
  credentials: { accessKeyId: "floci", secretAccessKey: "floci" },
});

console.log(await s3.send(new ListBucketsCommand({})));`,
    java: `S3Client s3 = S3Client.builder()
    .endpointOverride(URI.create("${endpoint}"))
    .region(Region.US_EAST_1)
    .credentialsProvider(StaticCredentialsProvider.create(
        AwsBasicCredentials.create("floci", "floci")))
    .forcePathStyle(true)
    .build();`,
    shell: `# All AWS CLI commands work — just add --endpoint-url
$ aws --endpoint-url ${endpoint} s3 ls

# Or set it once for the session:
$ export AWS_ENDPOINT_URL=${endpoint}
$ aws s3 ls`,
  };
}

const TABS = [
  { id: 'python', label: 'boto3',        lang: 'python' },
  { id: 'js',     label: 'AWS SDK v3',   lang: 'js' },
  { id: 'java',   label: 'AWS SDK v2',   lang: 'java' },
  { id: 'shell',  label: 'AWS CLI',      lang: 'shell' },
];

function SdkDialog({ open, onClose, resource, endpoint, region }) {
  const [tab, setTab] = React.useState('python');
  const [copied, setCopied] = React.useState(false);
  const snips = React.useMemo(() => getSnippets({
    kind: resource?.kind || 'endpoint',
    endpoint: endpoint || 'http://localhost:4566',
    region: region || 'us-east-1',
    bucket: resource?.bucket || 'my-bucket',
    queue: resource?.queue,
  }), [resource, endpoint, region]);

  const copy = () => {
    navigator.clipboard?.writeText(snips[tab]);
    setCopied(true);
    setTimeout(() => setCopied(false), 1400);
    window.fciToast?.({ tone: 'ok', title: 'Snippet copied', body: TABS.find((t) => t.id === tab).label });
  };

  const labelFor = (r) => {
    if (!r || r.kind === 'endpoint') return { title: 'SDK snippet', sub: 'Point any AWS SDK at your Floci endpoint.' };
    if (r.kind === 's3-bucket') return { title: 'SDK snippet · S3 bucket', sub: 'Ready-to-paste code for this bucket.' };
    if (r.kind === 'sqs-queue') return { title: 'SDK snippet · SQS queue', sub: 'Ready-to-paste code for this queue.' };
    return { title: 'SDK snippet', sub: '' };
  };
  const meta = labelFor(resource);

  return (
    <Dialog open={open} onClose={onClose} maxWidth={680}>
      <style>{__SDK_CSS}</style>
      <div className="fci-sdk">
        <div className="fci-sdk-hd">
          <div className="icon-pill"><Icon name="terminal" size={18} /></div>
          <div style={{flex:1, minWidth:0}}>
            <h2>{meta.title}</h2>
            <p>{meta.sub}</p>
          </div>
          <Button variant="ghost" size="icon" onClick={onClose} className="close" aria-label="Close">
            <Icon name="x" size={15} />
          </Button>
        </div>

        {resource && resource.kind !== 'endpoint' && (
          <div className="fci-sdk-resource">
            {resource.kind === 's3-bucket' && (
              <span className="fci-sdk-resource-pill">
                <span className="label">Bucket</span>
                {resource.bucket}
              </span>
            )}
            {resource.kind === 'sqs-queue' && (
              <span className="fci-sdk-resource-pill">
                <span className="label">Queue</span>
                {resource.queue}
              </span>
            )}
            <span className="fci-sdk-resource-pill">
              <span className="label">Endpoint</span>
              {endpoint}
            </span>
            <span className="fci-sdk-resource-pill">
              <span className="label">Region</span>
              {region}
            </span>
          </div>
        )}

        <div className="fci-sdk-tabs" role="tablist">
          {TABS.map((t) => (
            <div key={t.id} className="fci-sdk-tab" data-active={tab === t.id ? 1 : 0}
                 onClick={() => setTab(t.id)} role="tab" aria-selected={tab === t.id}>
              {t.label}
              <span className="lang-tag">{t.id === 'python' ? '.py' : t.id === 'js' ? '.ts' : t.id === 'java' ? '.java' : '.sh'}</span>
            </div>
          ))}
        </div>

        <div className="fci-sdk-body">
          <div className="fci-sdk-code">
            <Button variant="default" size="sm" className="copy" onClick={copy}
                    icon={copied ? 'check' : 'copy'}>
              {copied ? 'Copied' : 'Copy'}
            </Button>
            <pre dangerouslySetInnerHTML={{ __html: highlight(snips[tab], TABS.find((t) => t.id === tab).lang) }} />
          </div>
        </div>

        <div className="fci-sdk-foot">
          <div className="left">
            <Icon name="info" size={12} />
            <span>Credentials are placeholders — Floci accepts any string.</span>
          </div>
          <a className="left" href="#" onClick={(e) => e.preventDefault()}>
            <Icon name="external" size={12} />
            Open docs
          </a>
        </div>
      </div>
    </Dialog>
  );
}

Object.assign(window, { SdkDialog });
