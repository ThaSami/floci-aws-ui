// pages-r3.jsx — Round 3 polish: reusable EmptyState, ComingSoonService stub,
// per-service CLI examples, shared vote store.

// ── Shared vote store ───────────────────────────────────────────────────────
// Persists in localStorage so votes survive reloads. Pub-sub keeps sidebar &
// coming-soon page in sync without lifting state through React.
const __FLOCI_VOTES_KEY = 'floci.votes.v1';
const VoteStore = (() => {
  if (window.__fci_voteStore) return window.__fci_voteStore;
  const seed = {
    lambda: 412, dynamodb: 318, apigateway: 287, sns: 264, secrets: 198,
    iam: 176, ses: 142, kinesis: 121, eventbridge: 109, bedrock: 91,
    cloudformation: 84, cloudwatch: 79, stepfunctions: 67, cognito: 58,
    kms: 52, route53: 48, ecs: 44, athena: 41, glue: 37, redshift: 31,
    sagemaker: 28, opensearch: 26, firehose: 22, neptune: 19, mq: 16,
    cloudfront: 14, vpc: 12, elb: 11, ec2: 10, batch: 9,
    lightsail: 8, ebs: 7, efs: 7, glacier: 5,
    timestream: 5, elasticache: 5, acm: 4, sts: 4,
    rekognition: 3, translate: 3, comprehend: 3,
    logs: 3, xray: 2, ssm: 2,
  };
  let voted = {};
  let data = { ...seed };
  try {
    const raw = JSON.parse(localStorage.getItem(__FLOCI_VOTES_KEY) || '{}');
    voted = raw.voted || {};
    Object.keys(voted).forEach((k) => { data[k] = (seed[k] || 0) + 1; });
  } catch (e) { /* corrupted — ignore */ }
  const listeners = new Set();
  const persist = () => { try { localStorage.setItem(__FLOCI_VOTES_KEY, JSON.stringify({ voted })); } catch (e) {} };
  const store = {
    getCount: (id) => data[id] || 0,
    hasVoted: (id) => !!voted[id],
    vote(id) {
      if (voted[id]) return false;
      voted[id] = true;
      data[id] = (data[id] || 0) + 1;
      persist();
      listeners.forEach((l) => l());
      return true;
    },
    unvote(id) {
      if (!voted[id]) return;
      delete voted[id];
      data[id] = Math.max(0, (data[id] || 0) - 1);
      persist();
      listeners.forEach((l) => l());
    },
    subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },
  };
  window.__fci_voteStore = store;
  return store;
})();

function useVotes(id) {
  // Subscribe — re-render on store changes.
  const [, force] = React.useReducer((x) => x + 1, 0);
  React.useEffect(() => VoteStore.subscribe(force), []);
  return { count: VoteStore.getCount(id), voted: VoteStore.hasVoted(id), vote: () => VoteStore.vote(id) };
}

// ── Per-service CLI examples ────────────────────────────────────────────────
// Used by the coming-soon stub. Each value is the meat of an AWS-CLI command;
// the stub prefixes `aws --endpoint-url http://localhost:4566 `.
const SERVICE_CLI = {
  lambda:        ['lambda create-function --function-name my-fn --runtime nodejs20.x \\', '  --handler index.handler --zip-file fileb://fn.zip --role arn:aws:iam::000000000000:role/lambda-exec'],
  ec2:           ['ec2 run-instances --image-id ami-floci --instance-type t2.micro --count 1'],
  ecs:           ['ecs create-cluster --cluster-name dev-cluster'],
  batch:         ['batch create-compute-environment --compute-environment-name dev-env --type MANAGED'],
  lightsail:     ['lightsail create-instances --instance-names dev-1 --availability-zone us-east-1a --blueprint-id ubuntu_22_04 --bundle-id nano_3_0'],
  ebs:           ['ec2 create-volume --availability-zone us-east-1a --size 8'],
  efs:           ['efs create-file-system --creation-token dev-fs-1'],
  glacier:       ['glacier create-vault --vault-name cold-archive --account-id -'],
  dynamodb:      ['dynamodb create-table --table-name Orders \\', '  --attribute-definitions AttributeName=id,AttributeType=S \\', '  --key-schema AttributeName=id,KeyType=HASH --billing-mode PAY_PER_REQUEST'],
  rds:           ['rds create-db-instance --db-instance-identifier dev-pg --engine postgres --master-username floci --master-user-password floci --allocated-storage 20 --db-instance-class db.t3.micro'],
  elasticache:   ['elasticache create-cache-cluster --cache-cluster-id dev-redis --engine redis --cache-node-type cache.t3.micro --num-cache-nodes 1'],
  neptune:       ['neptune create-db-cluster --db-cluster-identifier dev-graph --engine neptune'],
  timestream:    ['timestream-write create-database --database-name metrics'],
  sns:           ['sns create-topic --name new-orders'],
  eventbridge:   ['events put-rule --name nightly --schedule-expression "rate(1 day)"'],
  ses:           ['ses verify-email-identity --email-address founder@floci.io'],
  mq:            ['mq create-broker --broker-name dev --engine-type ACTIVEMQ --engine-version 5.17 --host-instance-type mq.t3.micro --deployment-mode SINGLE_INSTANCE --users Username=floci,Password=flociflocifloci'],
  apigateway:    ['apigateway create-rest-api --name floci-api'],
  cloudfront:    ['cloudfront create-distribution --origin-domain-name cdn-static.s3.localhost:4566'],
  route53:       ['route53 create-hosted-zone --name floci.local --caller-reference $(uuidgen)'],
  vpc:           ['ec2 create-vpc --cidr-block 10.0.0.0/16'],
  elb:           ['elbv2 create-load-balancer --name dev-lb --subnets subnet-floci1 subnet-floci2'],
  iam:           ['iam create-role --role-name lambda-exec \\', '  --assume-role-policy-document file://trust-policy.json'],
  kms:           ['kms create-key --description "dev signing key"'],
  secrets:       ['secretsmanager create-secret --name db/dev/password --secret-string \'{"password":"hunter2"}\''],
  cognito:       ['cognito-idp create-user-pool --pool-name floci-dev'],
  acm:           ['acm request-certificate --domain-name floci.local --validation-method DNS'],
  sts:           ['sts assume-role --role-arn arn:aws:iam::000000000000:role/dev --role-session-name local'],
  athena:        ['athena start-query-execution --query-string "SELECT * FROM events LIMIT 10" --result-configuration OutputLocation=s3://athena-results/'],
  firehose:      ['firehose create-delivery-stream --delivery-stream-name events \\', '  --s3-destination-configuration RoleARN=arn:aws:iam::000000000000:role/firehose,BucketARN=arn:aws:s3:::analytics-staging-2025'],
  kinesis:       ['kinesis create-stream --stream-name clickstream --shard-count 1'],
  glue:          ['glue create-database --database-input Name=dev'],
  redshift:      ['redshift create-cluster --cluster-identifier dev-warehouse --node-type dc2.large --master-username floci --master-user-password Floci1234'],
  opensearch:    ['opensearch create-domain --domain-name search --engine-version OpenSearch_2.11'],
  bedrock:       ['bedrock-runtime invoke-model --model-id anthropic.claude-3-5-sonnet --body \'{"messages":[{"role":"user","content":"hi"}]}\' /dev/stdout'],
  sagemaker:     ['sagemaker create-endpoint --endpoint-name dev --endpoint-config-name dev-config'],
  comprehend:    ['comprehend detect-sentiment --text "Floci ships in 24 ms" --language-code en'],
  rekognition:   ['rekognition detect-labels --image \'{"S3Object":{"Bucket":"floci-images-dev","Name":"hero.jpg"}}\''],
  translate:     ['translate translate-text --text "Hello" --source-language-code en --target-language-code fr'],
  stepfunctions: ['stepfunctions create-state-machine --name nightly --definition file://sm.json --role-arn arn:aws:iam::000000000000:role/sm'],
  cloudformation:['cloudformation create-stack --stack-name dev --template-body file://template.yml'],
  cloudwatch:    ['cloudwatch put-metric-data --namespace floci --metric-name requests --value 1'],
  logs:          ['logs create-log-group --log-group-name /floci/dev'],
  xray:          ['xray put-trace-segments --trace-segment-documents \'{"trace_id":"1-abc","id":"def","name":"floci-dev","start_time":1700000000,"end_time":1700000001}\''],
  ssm:           ['ssm put-parameter --name /floci/dev/api-key --value "k_floci_1234" --type SecureString'],
};
// Per-service progress hint (synthetic) so each stub has different roadmap depth.
function progressFor(id) {
  // deterministic from id length / hash
  let h = 0; for (const c of id) h = (h * 31 + c.charCodeAt(0)) & 0xffff;
  return 8 + (h % 70); // 8–77%
}

// ── EmptyState (reusable) ───────────────────────────────────────────────────
const __ES_CSS = `
  .fci-es { position: relative; padding: 88px 32px 80px; border-radius: var(--radius-xl);
    background:
      radial-gradient(700px 320px at 50% 0%, color-mix(in oklab, var(--accent) 18%, transparent), transparent 70%),
      radial-gradient(500px 240px at 50% 100%, color-mix(in oklab, var(--accent) 8%, transparent), transparent 70%),
      var(--surface);
    border:1px solid var(--border-soft); box-shadow: var(--shadow-2); overflow:hidden; text-align:center; }
  .fci-es[data-size="inline"] { padding: 56px 24px 48px; }
  .fci-es::before { content:''; position:absolute; inset:0; pointer-events:none;
    background-image:
      linear-gradient(to right, color-mix(in oklab, var(--accent) 8%, transparent) 1px, transparent 1px),
      linear-gradient(to bottom, color-mix(in oklab, var(--accent) 8%, transparent) 1px, transparent 1px);
    background-size: 32px 32px;
    mask-image: radial-gradient(420px 220px at 50% 0%, black 30%, transparent 75%); }
  .fci-es .glyph { position:relative; width:72px; height:72px; margin: 0 auto 22px; border-radius: 18px;
    background: var(--elevated); border:1px solid var(--border); display:flex; align-items:center; justify-content:center;
    color: var(--accent); box-shadow: var(--shadow-3); }
  .fci-es .glyph::after { content:''; position:absolute; inset:-1px; border-radius: 18px;
    box-shadow: 0 0 60px 12px color-mix(in oklab, var(--accent) 22%, transparent); pointer-events:none; z-index:-1; }
  .fci-es[data-size="inline"] .glyph { width: 52px; height: 52px; margin-bottom: 16px; border-radius: 14px; }
  .fci-es h2 { font: 600 32px/1.1 "Geist"; letter-spacing:-.022em; margin: 0 0 12px; color: var(--text); position:relative; }
  .fci-es[data-size="inline"] h2 { font-size: 22px; }
  .fci-es p { font: 15px/1.55 "Geist"; color: var(--text-muted); margin: 0 auto 24px; max-width: 50ch; position:relative; }
  .fci-es[data-size="inline"] p { font-size: 13.5px; margin-bottom: 18px; }
  .fci-es .cta { display:inline-flex; gap:10px; position:relative; }
  .fci-es .cli { display:flex; align-items:center; justify-content:center; gap:10px; margin: 26px auto 0; max-width: 540px;
    padding: 10px 14px; border-radius: 10px; background: var(--bg-sunken); border:1px solid var(--border-soft);
    font: 12.5px/1 "JetBrains Mono", ui-monospace, monospace; color: var(--text-1); position:relative; }
  .fci-es .cli .label { font: 500 10.5px/1 "Geist"; color: var(--text-muted); letter-spacing:.08em; text-transform:uppercase; }
  .fci-es .cli .cmd { flex: 1; min-width:0; overflow-x:auto; white-space:nowrap; text-align: left; }
  .fci-es .cli .copy-mini { background: transparent; border: 0; color: var(--text-muted); display:flex; flex-shrink:0; }
  .fci-es .cli .copy-mini:hover { color: var(--text); }
`;

function EmptyState({
  icon = 'bucket',
  title = 'Nothing here yet',
  description,
  primaryAction,
  secondaryAction,
  cliCommand,
  cliLabel = 'Or with the CLI',
  size = 'hero', // 'hero' | 'inline'
}) {
  return (
    <>
      <style>{__ES_CSS}</style>
      <div className="fci-es" data-size={size}>
        <div className="glyph"><Icon name={icon} size={size === 'inline' ? 22 : 32} stroke={1.4} /></div>
        <h2>{title}</h2>
        {description && <p>{description}</p>}
        {(primaryAction || secondaryAction) && (
          <div className="cta">
            {primaryAction && (
              <Button variant="primary" size={size === 'hero' ? 'lg' : undefined}
                      icon={primaryAction.icon}
                      onClick={primaryAction.onClick}>{primaryAction.label}</Button>
            )}
            {secondaryAction && (
              <Button variant="outline" size={size === 'hero' ? 'lg' : undefined}
                      icon={secondaryAction.icon}
                      onClick={secondaryAction.onClick}>{secondaryAction.label}</Button>
            )}
          </div>
        )}
        {cliCommand && (
          <div className="cli">
            <span className="label">{cliLabel}</span>
            <span className="cmd">
              <span style={{color:'var(--text-faint)'}}>$&nbsp;</span>{cliCommand}
            </span>
            <button className="copy-mini" onClick={() => { navigator.clipboard?.writeText(cliCommand); window.fciToast?.({ tone: 'ok', title: 'Copied' }); }}>
              <Icon name="copy" size={13} />
            </button>
          </div>
        )}
      </div>
    </>
  );
}

// ── Coming-soon Service stub ────────────────────────────────────────────────
const __CS_CSS = `
  .fci-cs { display:grid; grid-template-columns: minmax(0, 1fr) 320px; gap: 24px; }
  @media (max-width: 1100px) { .fci-cs { grid-template-columns: 1fr; } }

  .fci-cs-hero { position:relative; padding: 40px 36px 36px; border-radius: var(--radius-xl);
    background:
      radial-gradient(800px 360px at 0% 0%, color-mix(in oklab, var(--accent) 18%, transparent), transparent 65%),
      radial-gradient(500px 240px at 100% 100%, color-mix(in oklab, var(--accent) 10%, transparent), transparent 65%),
      var(--surface);
    border:1px solid var(--border-soft); box-shadow: var(--shadow-2); overflow:hidden; }
  .fci-cs-hero::before { content:''; position:absolute; inset:0; pointer-events:none;
    background-image:
      linear-gradient(to right, color-mix(in oklab, var(--accent) 7%, transparent) 1px, transparent 1px),
      linear-gradient(to bottom, color-mix(in oklab, var(--accent) 7%, transparent) 1px, transparent 1px);
    background-size: 36px 36px;
    mask-image: radial-gradient(700px 360px at 0% 0%, black 20%, transparent 75%); }
  .fci-cs-hero > * { position: relative; }
  .fci-cs-glyph { width: 72px; height: 72px; border-radius: 18px; background: var(--elevated);
    border:1px solid var(--border); display:flex; align-items:center; justify-content:center;
    color: var(--accent); box-shadow: var(--shadow-3); margin-bottom: 22px; }
  .fci-cs-cat { font: 500 11px/1 "Geist"; color: var(--text-muted); letter-spacing: .08em; text-transform: uppercase; }
  .fci-cs-hero h1 { font: 600 42px/1.05 "Geist"; letter-spacing: -.025em; color: var(--text); margin: 8px 0 12px; }
  .fci-cs-hero p { font: 16px/1.5 "Geist"; color: var(--text-1); margin: 0 0 24px; max-width: 56ch; }
  .fci-cs-tags { display:flex; align-items:center; gap: 8px; flex-wrap: wrap; margin-bottom: 28px; }
  .fci-cs-tag { display:inline-flex; align-items:center; gap:5px; height: 22px; padding: 0 8px; border-radius: 5px;
    font: 500 11.5px/1 "Geist"; background: var(--surface); border:1px solid var(--border-soft); color: var(--text-1); }
  .fci-cs-tag.warn { background: var(--warn-soft); color: color-mix(in oklab, var(--warn) 50%, var(--text)); border-color: color-mix(in oklab, var(--warn) 30%, var(--border)); }

  .fci-cs-vote { display:flex; align-items:center; gap: 12px; padding: 12px 14px; border-radius: 12px;
    background: var(--elevated); border:1px solid var(--border); box-shadow: var(--shadow-1); }
  .fci-cs-vote .count-block { display:flex; flex-direction:column; align-items:center; padding: 6px 10px;
    background: var(--surface-3); border-radius: 8px; min-width: 64px; }
  .fci-cs-vote .count-block .n { font: 600 22px/1 "Geist"; letter-spacing:-.015em; color: var(--text); font-variant-numeric: tabular-nums; }
  .fci-cs-vote .count-block .l { font: 500 10px/1 "Geist"; color: var(--text-muted); letter-spacing:.06em; text-transform:uppercase; margin-top: 4px; }
  .fci-cs-vote .meta { font: 13px/1.45 "Geist"; color: var(--text-1); }
  .fci-cs-vote .meta b { color: var(--text); }
  .fci-cs-vote .meta .sub { color: var(--text-muted); font-size: 11.5px; margin-top: 2px; }
  .fci-cs-vote .grow { flex: 1; }

  .fci-cs-cli { margin-top: 22px; }
  .fci-cs-cli h3 { font: 600 13px/1 "Geist"; color: var(--text-1); margin: 0 0 8px; display:flex; align-items:center; gap:6px; }
  .fci-cs-cli h3 .ph { font: 500 10.5px/1 "Geist"; color: var(--text-muted); letter-spacing:.06em; text-transform:uppercase;
    padding: 2px 6px; border-radius: 4px; background: var(--surface-3); }
  .fci-cs-cli .block { position:relative; background: var(--bg-sunken); border:1px solid var(--border-soft);
    border-radius: 10px; padding: 14px 16px; font: 12.5px/1.7 "JetBrains Mono", ui-monospace, monospace; color: var(--text-1);
    overflow-x: auto; white-space: pre; }
  .fci-cs-cli .block .comment { color: var(--text-faint); }
  .fci-cs-cli .block .copy { position:absolute; top:8px; right:8px; }
  .fci-cs-cli .block .prompt { color: var(--text-faint); user-select:none; }

  /* right column */
  .fci-cs-side { display:flex; flex-direction: column; gap: 16px; }
  .fci-cs-card { padding: 16px; border-radius: var(--radius-lg); background: var(--surface);
    border:1px solid var(--border-soft); box-shadow: var(--shadow-1); }
  .fci-cs-card h3 { font: 600 12px/1 "Geist"; color: var(--text-muted); letter-spacing: .06em; text-transform: uppercase; margin: 0 0 12px; }
  .fci-cs-card .row { display:flex; align-items:center; justify-content:space-between; padding: 6px 0; font-size: 13px; }
  .fci-cs-card .row .k { color: var(--text-muted); }
  .fci-cs-card .row .v { color: var(--text); font: 500 13px/1 "Geist"; font-variant-numeric: tabular-nums; }
  .fci-cs-card hr { border:0; border-top: 1px solid var(--border-soft); margin: 8px 0; }

  /* roadmap */
  .fci-cs-progress { display:flex; flex-direction:column; gap: 8px; }
  .fci-cs-progress .bar { height: 8px; background: var(--surface-3); border-radius:99px; overflow:hidden; position:relative; }
  .fci-cs-progress .bar i { display:block; height: 100%; background: linear-gradient(90deg, var(--accent), color-mix(in oklab, var(--accent) 80%, oklch(0.7 0.15 60))); border-radius:99px; transition: width .4s cubic-bezier(.3,.7,.2,1); position: relative; }
  .fci-cs-progress .bar i::after { content:''; position:absolute; right:0; top:-3px; bottom:-3px; width:14px;
    background: radial-gradient(circle, color-mix(in oklab, var(--accent) 40%, transparent), transparent 70%); }
  .fci-cs-progress .label { display:flex; justify-content:space-between; align-items: baseline; font-size: 12px; color: var(--text-muted); }
  .fci-cs-progress .label .pct { color: var(--text); font: 600 13px/1 "Geist"; font-variant-numeric: tabular-nums; }
  .fci-cs-progress .steps { display:flex; gap:12px; margin-top: 6px; flex-wrap: wrap; }
  .fci-cs-progress .step { display:flex; align-items:center; gap: 5px; font: 11.5px/1.2 "Geist"; color: var(--text-muted); }
  .fci-cs-progress .step .dot { width: 7px; height: 7px; border-radius:99px; background: var(--border-strong); }
  .fci-cs-progress .step[data-done="1"] { color: var(--text-1); }
  .fci-cs-progress .step[data-done="1"] .dot { background: var(--ok); }
  .fci-cs-progress .step[data-active="1"] { color: var(--accent-text); font-weight: 500; }
  .fci-cs-progress .step[data-active="1"] .dot { background: var(--accent); box-shadow: 0 0 0 3px color-mix(in oklab, var(--accent) 18%, transparent); }

  /* peer list */
  .fci-cs-peer { display:flex; align-items:center; gap:8px; padding: 8px 6px; border-radius: 7px; cursor:default; transition: background .12s; }
  .fci-cs-peer:hover { background: var(--surface-2); }
  .fci-cs-peer .nm { flex:1; font: 500 12.5px/1.2 "Geist"; color: var(--text-1); }
  .fci-cs-peer .cnt { font: 500 11.5px/1 "Geist"; font-variant-numeric: tabular-nums; color: var(--text-muted); padding: 2px 6px; border-radius: 4px; background: var(--surface-3); }
`;

function ComingSoonService({ serviceId, onNavigate }) {
  const all = SERVICE_GROUPS.flatMap((g) => g.services.map((s) => ({ ...s, group: g.label, groupId: g.id })));
  const svc = all.find((s) => s.id === serviceId) || all[0];
  const cliLines = SERVICE_CLI[serviceId] || ['# Command preview coming soon'];
  const cli = cliLines.join('\n');
  const { count, voted, vote } = useVotes(serviceId);
  const progress = progressFor(serviceId);

  const peers = all.filter((s) => s.groupId === svc.groupId && s.id !== svc.id && (s.status !== 'active'))
    .sort((a, b) => VoteStore.getCount(b.id) - VoteStore.getCount(a.id))
    .slice(0, 5);

  // roadmap steps — interpolate from progress
  const steps = [
    { label: 'Spec', pct: 18 },
    { label: 'Mock', pct: 38 },
    { label: 'Implement', pct: 58 },
    { label: 'Tests', pct: 80 },
    { label: 'Ship', pct: 100 },
  ];

  const onVote = () => {
    if (voted) return;
    vote();
    window.fciToast?.({
      tone: 'ok', title: 'Vote recorded',
      body: `Floci team sees +1 for ${svc.name}. Thanks for the signal.`,
    });
  };

  return (
    <>
      <style>{window.__PAGE_CSS}</style>
      <style>{__CS_CSS}</style>
      <div className="fci-pg fci-page">
        <div className="fci-pg-hd" style={{paddingBottom: 16}}>
          <div>
            <p style={{color:'var(--text-faint)', fontSize:12.5, margin: 0, display:'flex', alignItems:'center', gap:6}}>
              <Icon name="arrowleft" size={11} stroke={2} />
              <span style={{cursor:'default'}} onClick={() => onNavigate({ page: 'dashboard' })}>Dashboard</span>
            </p>
            <h1 style={{display:'flex', alignItems:'center', gap:10, marginTop: 8}}>
              {svc.name}
              <Badge tone="warn" size="sm">Coming soon</Badge>
            </h1>
            <p>{svc.desc} — Floci wants to ship it locally.</p>
          </div>
          <div className="actions">
            <Button variant="ghost" icon="github">Discuss on GitHub</Button>
            <Button variant={voted ? 'subtle' : 'primary'} icon={voted ? 'check' : 'arrowup'} onClick={onVote}>
              {voted ? 'Voted · thanks!' : `Vote for ${svc.name}`}
            </Button>
          </div>
        </div>

        <div className="fci-cs">
          <div>
            {/* Hero */}
            <div className="fci-cs-hero">
              <div className="fci-cs-glyph"><Icon name={svc.id === 'lambda' ? 'zap' : svc.id === 'dynamodb' ? 'database' : svc.id === 'sns' ? 'send' : svc.id === 'iam' ? 'shieldCheck' : 'bolt'} size={32} stroke={1.5}/></div>
              <div className="fci-cs-cat">{svc.group} · {svc.name}</div>
              <h1>{svc.name} is on the roadmap.</h1>
              <p>{svc.desc}. Floci aims to support every common path of this service so your existing code runs unchanged — same SDK calls, same endpoints, just <span className="mono" style={{color:'var(--text)'}}>localhost:4566</span> instead of AWS.</p>
              <div className="fci-cs-tags">
                <span className="fci-cs-tag warn"><StatusDot status="warn" size={6} pulse={false} /> Not yet available</span>
                <span className="fci-cs-tag">{count.toLocaleString()} votes</span>
                <span className="fci-cs-tag">{svc.group}</span>
              </div>

              <div className="fci-cs-vote">
                <div className="count-block">
                  <div className="n">{count.toLocaleString()}</div>
                  <div className="l">Votes</div>
                </div>
                <div className="meta">
                  <div><b>{voted ? 'You\u2019re on this one' : `Help ${svc.name} jump the queue`}</b></div>
                  <div className="sub">{voted ? 'You\u2019ll be the first to know when it ships.' : 'Votes shape the roadmap. Click once — Floci sees the signal.'}</div>
                </div>
                <div className="grow" />
                <Button variant={voted ? 'subtle' : 'primary'} icon={voted ? 'check' : 'arrowup'} onClick={onVote}>
                  {voted ? 'Voted' : 'Vote'}
                </Button>
              </div>

              {/* CLI preview */}
              <div className="fci-cs-cli">
                <h3>What it'll look like <span className="ph">preview</span></h3>
                <div className="block">
                  <Button variant="default" size="sm" className="copy" icon="copy"
                          onClick={() => { navigator.clipboard?.writeText('aws --endpoint-url http://localhost:4566 ' + cli.replace(/\\\n\s*/g, '')); window.fciToast?.({ tone: 'ok', title: 'Copied' }); }}>
                    Copy
                  </Button>
                  <span className="comment"># When {svc.name} lands, your existing code works as-is.</span>{'\n'}
                  <span className="prompt">$ </span>aws --endpoint-url http://localhost:4566 \{'\n'}
                  {'    '}{cliLines.map((l, i) => <React.Fragment key={i}>{i>0 ? '    ' : ''}{l}{'\n'}</React.Fragment>)}
                </div>
              </div>
            </div>
          </div>

          {/* Right column: progress, similar services, related links */}
          <div className="fci-cs-side">
            <div className="fci-cs-card">
              <h3>Implementation progress</h3>
              <div className="fci-cs-progress">
                <div className="bar"><i style={{width: progress + '%'}}/></div>
                <div className="label">
                  <span>Best estimate</span>
                  <span className="pct">{progress}%</span>
                </div>
                <div className="steps">
                  {steps.map((s) => (
                    <div key={s.label} className="step"
                         data-done={progress > s.pct ? 1 : 0}
                         data-active={progress <= s.pct && progress > (steps[steps.indexOf(s) - 1]?.pct || 0) ? 1 : 0}>
                      <span className="dot" />{s.label}
                    </div>
                  ))}
                </div>
              </div>
              <hr />
              <div className="row"><span className="k">Tracking issue</span><span className="v" style={{display:'inline-flex',alignItems:'center',gap:4}}><Icon name="external" size={11}/>#{208 + serviceId.length}</span></div>
              <div className="row"><span className="k">Reference</span><span className="v" style={{fontSize: 12, fontFamily: 'JetBrains Mono'}}>AWS {svc.name}</span></div>
              <div className="row"><span className="k">Ships in</span><span className="v">v0.2{(serviceId.charCodeAt(0) % 6)}.x</span></div>
            </div>

            {peers.length > 0 && (
              <div className="fci-cs-card">
                <h3>Also in {svc.group}</h3>
                {peers.map((p) => (
                  <div key={p.id} className="fci-cs-peer" onClick={() => onNavigate({ page:'service', service: p.id })}>
                    <Icon name="bolt" size={12} style={{color: 'var(--text-faint)'}}/>
                    <span className="nm">{p.name}</span>
                    <span className="cnt">{VoteStore.getCount(p.id).toLocaleString()}</span>
                  </div>
                ))}
              </div>
            )}

            <div className="fci-cs-card" style={{background: 'var(--accent-soft)', border: '1px solid var(--accent-soft-border)'}}>
              <h3 style={{color: 'var(--accent-text)'}}>Want it sooner?</h3>
              <p style={{font:'13px/1.5 Geist', color: 'var(--text-1)', margin: '0 0 12px'}}>
                Floci is open source. Reference the AWS API spec, open a PR — most services land in a weekend once someone gets it started.
              </p>
              <Button variant="default" icon="github">Open contributor guide</Button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

Object.assign(window, { EmptyState, ComingSoonService, useVotes, VoteStore, SERVICE_CLI });
