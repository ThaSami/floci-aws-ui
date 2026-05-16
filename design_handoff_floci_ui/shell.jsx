// shell.jsx — Sidebar, Topbar, ConnectionStatus, CommandPalette

// ── Service catalogue ────────────────────────────────────────────────────────
// Real AWS-ish service identifiers grouped roughly like AWS Console categories.
// 2 active (S3, SQS), 43 coming soon. Lucide-generic icons, no AWS branding.
const SERVICE_GROUPS = [
  { id: 'compute', label: 'Compute', icon: 'group_compute', services: [
    { id: 'lambda', name: 'Lambda', desc: 'Run code without provisioning servers' },
    { id: 'ec2',    name: 'EC2',    desc: 'Virtual servers in the cloud' },
    { id: 'ecs',    name: 'ECS',    desc: 'Container orchestration' },
    { id: 'batch',  name: 'Batch',  desc: 'Run batch computing jobs' },
    { id: 'lightsail', name: 'Lightsail', desc: 'Simple cloud servers' },
  ]},
  { id: 'storage', label: 'Storage', icon: 'group_storage', services: [
    { id: 's3', name: 'S3', desc: 'Object storage', status: 'active' },
    { id: 'ebs', name: 'EBS', desc: 'Block storage for EC2' },
    { id: 'efs', name: 'EFS', desc: 'Managed file system' },
    { id: 'glacier', name: 'Glacier', desc: 'Archive storage' },
  ]},
  { id: 'database', label: 'Database', icon: 'group_db', services: [
    { id: 'dynamodb', name: 'DynamoDB', desc: 'NoSQL key-value' },
    { id: 'rds', name: 'RDS', desc: 'Relational databases' },
    { id: 'elasticache', name: 'ElastiCache', desc: 'In-memory caching' },
    { id: 'neptune', name: 'Neptune', desc: 'Graph database' },
    { id: 'timestream', name: 'Timestream', desc: 'Time series database' },
  ]},
  { id: 'messaging', label: 'Messaging', icon: 'group_msg', services: [
    { id: 'sqs', name: 'SQS', desc: 'Message queues', status: 'active' },
    { id: 'sns', name: 'SNS', desc: 'Pub/sub notifications' },
    { id: 'eventbridge', name: 'EventBridge', desc: 'Event bus' },
    { id: 'ses', name: 'SES', desc: 'Email delivery' },
    { id: 'mq', name: 'MQ', desc: 'Managed message broker' },
  ]},
  { id: 'networking', label: 'Networking', icon: 'group_net', services: [
    { id: 'apigateway', name: 'API Gateway', desc: 'Create, deploy, manage APIs' },
    { id: 'cloudfront', name: 'CloudFront', desc: 'Content delivery network' },
    { id: 'route53', name: 'Route 53', desc: 'DNS' },
    { id: 'vpc', name: 'VPC', desc: 'Virtual private cloud' },
    { id: 'elb', name: 'ELB', desc: 'Load balancing' },
  ]},
  { id: 'security', label: 'Security & Identity', icon: 'group_sec', services: [
    { id: 'iam', name: 'IAM', desc: 'Identity & access' },
    { id: 'kms', name: 'KMS', desc: 'Key management' },
    { id: 'secrets', name: 'Secrets Manager', desc: 'Secret rotation & access' },
    { id: 'cognito', name: 'Cognito', desc: 'User identity' },
    { id: 'acm', name: 'ACM', desc: 'TLS certificates' },
    { id: 'sts', name: 'STS', desc: 'Temporary credentials' },
  ]},
  { id: 'analytics', label: 'Analytics', icon: 'group_analytics', services: [
    { id: 'athena', name: 'Athena', desc: 'Query S3 with SQL' },
    { id: 'firehose', name: 'Kinesis Firehose', desc: 'Deliver streams to stores' },
    { id: 'kinesis', name: 'Kinesis Streams', desc: 'Real-time data streams' },
    { id: 'glue', name: 'Glue', desc: 'Serverless ETL' },
    { id: 'redshift', name: 'Redshift', desc: 'Data warehouse' },
    { id: 'opensearch', name: 'OpenSearch', desc: 'Search & analytics' },
  ]},
  { id: 'ml', label: 'AI & ML', icon: 'group_ml', services: [
    { id: 'bedrock', name: 'Bedrock', desc: 'Foundation models' },
    { id: 'sagemaker', name: 'SageMaker', desc: 'ML training & hosting' },
    { id: 'comprehend', name: 'Comprehend', desc: 'Natural language processing' },
    { id: 'rekognition', name: 'Rekognition', desc: 'Image & video analysis' },
    { id: 'translate', name: 'Translate', desc: 'Machine translation' },
  ]},
  { id: 'other', label: 'Developer Tools', icon: 'group_other', services: [
    { id: 'stepfunctions', name: 'Step Functions', desc: 'Workflow orchestration' },
    { id: 'cloudformation', name: 'CloudFormation', desc: 'Infrastructure as code' },
    { id: 'cloudwatch', name: 'CloudWatch', desc: 'Metrics & logs' },
    { id: 'logs', name: 'CloudWatch Logs', desc: 'Log aggregation' },
    { id: 'xray', name: 'X-Ray', desc: 'Distributed tracing' },
    { id: 'ssm', name: 'Systems Manager', desc: 'Parameter store & ops' },
  ]},
];

// ── Sidebar ──────────────────────────────────────────────────────────────────
const __SIDEBAR_CSS = `
  .fci-sb { position:relative; width: var(--sidebar-w); flex-shrink:0; height:100%; display:flex; flex-direction:column;
    background: var(--bg-sunken); border-right:1px solid var(--border-soft); transition: width .18s ease; }
  .fci-sb[data-collapsed="1"] { --sidebar-w: 56px; }
  .fci-sb-brand { display:flex; align-items:center; gap:8px; padding: 14px 14px 12px; height: var(--topbar-h); }
  .fci-sb-logo { width:26px; height:26px; border-radius:7px; flex-shrink:0;
    background: linear-gradient(150deg, oklch(0.78 0.16 35), oklch(0.68 0.18 25));
    display:flex; align-items:center; justify-content:center;
    box-shadow: inset 0 1px 0 rgba(255,255,255,.35), 0 1px 2px rgba(0,0,0,.18);
    color:#fff; font-weight:700; font-size:13px; letter-spacing:-.02em; position:relative; overflow:hidden; }
  .fci-sb-logo::after { content:''; position:absolute; inset:0; background: radial-gradient(circle at 30% 25%, rgba(255,255,255,.45), transparent 50%); pointer-events:none; }
  .fci-sb-name { font: 600 14px/1 "Geist"; letter-spacing:-.01em; }
  .fci-sb-version { font-size:10.5px; color:var(--text-muted); margin-top:3px; letter-spacing:.04em; text-transform:uppercase; }

  .fci-sb-scroll { flex:1; overflow-y:auto; padding: 4px 8px 12px; }
  .fci-sb-search { position:relative; padding: 0 8px 8px; }
  .fci-sb-search-input { width:100%; height:30px; padding: 0 30px 0 28px; border-radius:7px; border:1px solid var(--border);
    background: var(--surface); color:var(--text); font:13px/1 "Geist"; outline:none; transition: border-color .12s, background .12s; }
  .fci-sb-search-input:focus { border-color: var(--border-strong); background: var(--elevated); }
  .fci-sb-search-input::placeholder { color: var(--text-faint); }
  .fci-sb-search svg.leading { position:absolute; left:16px; top:50%; transform: translateY(-50%); color: var(--text-muted); }
  .fci-sb-search kbd { position:absolute; right:14px; top:50%; transform: translateY(-50%); }

  .fci-sb-group { padding: 4px 0 2px; }
  .fci-sb-group-h { display:flex; align-items:center; gap:8px; padding: 8px 10px 4px; cursor:default;
    font-size:10.5px; font-weight:600; color: var(--text-muted); text-transform:uppercase; letter-spacing:.08em;
    user-select:none; }
  .fci-sb-group-h:hover { color: var(--text-1); }
  .fci-sb-group-h .chev { margin-left:auto; opacity:.55; transition: transform .15s; }
  .fci-sb-group[data-open="0"] .chev { transform: rotate(-90deg); }
  .fci-sb-group[data-open="0"] .fci-sb-items { display:none; }
  .fci-sb-items { display:flex; flex-direction:column; gap:1px; padding: 2px 0 4px; }

  .fci-sb-item { position:relative; display:flex; align-items:center; gap:9px; padding: 0 10px 0 26px; height: 30px;
    border-radius:6px; color: var(--text-1); font-size: 13px; cursor:default; user-select:none; transition: background .12s, color .12s; }
  .fci-sb-item .name { flex:1; min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
  .fci-sb-item .soon { font-size:10.5px; color:var(--text-faint); letter-spacing:.04em; }
  .fci-sb-item:hover { background: var(--surface-2); color: var(--text); }
  .fci-sb-item[data-active="1"] { background: var(--accent-soft); color: var(--accent-text); }
  .fci-sb-item[data-active="1"]::before { content:''; position:absolute; left:8px; top:50%; transform: translateY(-50%);
    width:3px; height:14px; border-radius:2px; background: var(--accent); }
  .fci-sb-item[data-soon="1"] { color: var(--text-muted); }
  .fci-sb-item[data-soon="1"]:hover .vote-btn { opacity:1; transform: none; }
  .fci-sb-item .vote-btn { opacity:0; transform: translateX(4px); transition: opacity .12s, transform .12s;
    display:inline-flex; align-items:center; gap:3px; height:18px; padding: 0 6px; border-radius: 4px;
    background: var(--surface-3); border:1px solid var(--border-soft); font-size:10.5px; color: var(--text-muted); }
  .fci-sb-item .vote-btn:hover { background: var(--accent-soft); border-color: var(--accent-soft-border); color: var(--accent-text); }
  .fci-sb-item .vote-btn[data-voted="1"] { opacity:1; transform:none; background: var(--accent-soft); border-color: var(--accent-soft-border); color: var(--accent-text); }

  .fci-sb-ft { padding: 10px 12px; border-top:1px solid var(--border-soft); display:flex; align-items:center; gap:8px; background: var(--bg-sunken); }
  .fci-sb-stars { flex:1; display:flex; align-items:center; gap:8px; padding: 6px 9px; border-radius:7px;
    background: var(--surface); border:1px solid var(--border-soft); cursor:default; transition: background .12s, border-color .12s; }
  .fci-sb-stars:hover { background: var(--surface-2); border-color: var(--border); }
  .fci-sb-stars .count { font: 600 12.5px/1 "Geist"; font-variant-numeric: tabular-nums; }
  .fci-sb-stars .label { font-size: 11px; color: var(--text-muted); margin-left:auto; }
  .fci-sb-theme { width:30px; height:30px; border-radius:7px; display:inline-flex; align-items:center; justify-content:center;
    border:1px solid var(--border-soft); background: var(--surface); color: var(--text-1); cursor:default; transition: background .12s; }
  .fci-sb-theme:hover { background: var(--surface-2); }

  /* collapsed state */
  .fci-sb[data-collapsed="1"] .fci-sb-brand { padding-left: 14px; padding-right: 14px; }
  .fci-sb[data-collapsed="1"] .fci-sb-name, .fci-sb[data-collapsed="1"] .fci-sb-version,
  .fci-sb[data-collapsed="1"] .fci-sb-search, .fci-sb[data-collapsed="1"] .fci-sb-group-h,
  .fci-sb[data-collapsed="1"] .fci-sb-item .name, .fci-sb[data-collapsed="1"] .fci-sb-item .soon,
  .fci-sb[data-collapsed="1"] .fci-sb-item .vote-btn, .fci-sb[data-collapsed="1"] .fci-sb-stars .label { display:none; }
`;

function Sidebar({ collapsed, onToggleCollapsed, route, onNavigate, theme, setTheme }) {
  const [search, setSearch] = React.useState('');
  const [openGroups, setOpenGroups] = React.useState(() =>
    Object.fromEntries(SERVICE_GROUPS.map((g) => [g.id, true])));
  // Subscribe to the shared vote store so the sidebar updates when votes happen
  // on the coming-soon page (and vice versa).
  const [, forceRerender] = React.useReducer((x) => x + 1, 0);
  React.useEffect(() => window.VoteStore?.subscribe(forceRerender) || (() => {}), []);
  const filterMatch = (s) =>
    !search || s.name.toLowerCase().includes(search.toLowerCase()) || s.desc.toLowerCase().includes(search.toLowerCase());

  return (
    <>
      <style>{__SIDEBAR_CSS}</style>
      <aside className="fci-sb" data-collapsed={collapsed ? 1 : 0}>
        <div className="fci-sb-brand">
          <div className="fci-sb-logo">F</div>
          {!collapsed && (
            <div>
              <div className="fci-sb-name">Floci</div>
              <div className="fci-sb-version">v0.18.3 · local</div>
            </div>
          )}
        </div>

        {!collapsed && (
          <div className="fci-sb-search">
            <Icon name="search" size={13} className="leading" style={{position:'absolute', left:16, top:'50%', transform:'translateY(-50%)', color:'var(--text-muted)'}} />
            <input
              className="fci-sb-search-input"
              placeholder="Filter services…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onFocus={(e) => e.target.select()}
            />
            <kbd>/</kbd>
          </div>
        )}

        <div className="fci-sb-scroll">
          <div className="fci-sb-group" data-open="1" style={{ paddingTop:0 }}>
            <div className="fci-sb-items" style={{ padding: '0 0 4px' }}>
              <div className="fci-sb-item" data-active={route.page === 'dashboard' ? 1 : 0}
                   onClick={() => onNavigate({ page: 'dashboard' })}
                   style={{ paddingLeft: 10 }}>
                <Icon name="layout" size={15} />
                {!collapsed && <span className="name">Dashboard</span>}
              </div>
            </div>
          </div>

          {SERVICE_GROUPS.map((g) => {
            const filtered = g.services.filter(filterMatch);
            if (search && filtered.length === 0) return null;
            const open = openGroups[g.id];
            return (
              <div key={g.id} className="fci-sb-group" data-open={(search || open) ? 1 : 0}>
                {!collapsed && (
                  <div className="fci-sb-group-h" onClick={() => setOpenGroups((s) => ({ ...s, [g.id]: !s[g.id] }))}>
                    <Icon name={g.icon} size={12} stroke={1.6} />
                    <span>{g.label}</span>
                    <Icon name="chevdown" size={12} className="chev" stroke={2} />
                  </div>
                )}
                <div className="fci-sb-items">
                  {filtered.map((s) => {
                    const isActive = route.page === 'service' && route.service === s.id;
                    const isSoon = s.status !== 'active';
                    return (
                      <div key={s.id} className="fci-sb-item"
                           data-active={isActive ? 1 : 0} data-soon={isSoon ? 1 : 0}
                           onClick={() => onNavigate({ page: 'service', service: s.id })}>
                        <span className="name">{s.name}</span>
                        {!isSoon && !collapsed && <Badge tone="ok" size="sm" dot="ok">Active</Badge>}
                        {isSoon && !collapsed && (() => {
                          const voted = window.VoteStore?.hasVoted(s.id);
                          const count = window.VoteStore?.getCount(s.id) ?? 0;
                          return (
                            <button className="vote-btn" data-voted={voted ? 1 : 0}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      if (voted) return;
                                      const ok = window.VoteStore?.vote(s.id);
                                      if (ok) window.fciToast?.({ tone: 'ok', title: 'Vote recorded', body: `+1 for ${s.name}. Thanks for the signal.` });
                                    }}>
                              <Icon name={voted ? 'check' : 'arrowup'} size={10} stroke={2.2} />
                              <span className="tabular">{count}</span>
                            </button>
                          );
                        })()}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        <div className="fci-sb-ft">
          <a className="fci-sb-stars" href="#" onClick={(e) => e.preventDefault()}>
            <Icon name="github" size={14} />
            {!collapsed && <>
              <span className="count tabular">11.4k</span>
              <span className="label">stars</span>
            </>}
          </a>
          <button className="fci-sb-theme"
                  onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
                  aria-label="Toggle theme">
            <Icon name={theme === 'dark' ? 'sun' : 'moon'} size={14} />
          </button>
        </div>
      </aside>
    </>
  );
}

// ── ConnectionStatus — the brand moment ──────────────────────────────────────
const __CONN_CSS = `
  .fci-conn { display:inline-flex; align-items:center; gap:8px; height:30px; padding: 0 10px 0 9px;
    border:1px solid var(--border); border-radius:8px; background: var(--surface);
    cursor:default; transition: background .12s, border-color .12s; position:relative; }
  .fci-conn:hover { background: var(--surface-2); border-color: var(--border-strong); }
  .fci-conn .dot-wrap { position:relative; width:8px; height:8px; display:inline-flex; }
  .fci-conn .dot { position:absolute; inset:0; border-radius:99px; background: var(--ok);
    box-shadow: 0 0 0 0 color-mix(in oklab, var(--ok) 35%, transparent); animation: fci-pulse 2.2s ease-in-out infinite; }
  .fci-conn[data-status="warn"] .dot { background: var(--warn); animation: none; }
  .fci-conn[data-status="err"]  .dot { background: var(--err);  animation: none; }
  .fci-conn .endpoint { font: 500 12px/1 "JetBrains Mono", ui-monospace, monospace; color: var(--text); }
  .fci-conn .meta { font: 11.5px/1 "Geist"; color: var(--text-muted); font-variant-numeric: tabular-nums;
    border-left:1px solid var(--border); padding-left:8px; margin-left:2px; transition: opacity .15s; }
  .fci-conn .meta b { color: var(--text-1); font-weight:600; }
  .fci-conn .meta .brag { display:none; color: var(--accent-text); font-weight:500; }
  .fci-conn:hover .meta .normal { display:none; }
  .fci-conn:hover .meta .brag   { display:inline; }
  .fci-conn .endpoint-edit { width:14px; height:14px; display:inline-flex; align-items:center; justify-content:center;
    color: var(--text-faint); opacity:0; transition: opacity .12s; }
  .fci-conn:hover .endpoint-edit { opacity:1; }
  .fci-conn input.edit { width:200px; height:22px; padding: 0 6px; border-radius:5px; border:1px solid var(--accent);
    background: var(--surface); font: 500 12px/1 "JetBrains Mono", ui-monospace, monospace; color: var(--text); outline:none; }

  .fci-conn-pop { position:absolute; top: calc(100% + 6px); right:0; min-width: 280px;
    background: var(--elevated); border:1px solid var(--border); border-radius:10px; box-shadow: var(--shadow-pop);
    padding:12px; opacity:0; pointer-events:none; transform: translateY(-4px); transition: opacity .15s, transform .15s;
    z-index:100; }
  .fci-conn:hover .fci-conn-pop { opacity:1; pointer-events:auto; transform:none; }
  .fci-conn-pop .row { display:flex; align-items:center; justify-content:space-between; padding:4px 0; }
  .fci-conn-pop .row .k { font-size:11.5px; color: var(--text-muted); letter-spacing:.02em; }
  .fci-conn-pop .row .v { font: 500 12px/1 "JetBrains Mono", ui-monospace, monospace; color: var(--text); }
  .fci-conn-pop .row .v.ok { color: var(--ok); }
  .fci-conn-pop hr { margin: 8px 0; border-top:1px solid var(--border-soft); }
  .fci-conn-pop .brag { font-size:11.5px; color: var(--text-muted); display:flex; align-items:center; gap:6px; }
  .fci-conn-pop .brag b { color: var(--accent-text); font-weight:600; }
`;

function ConnectionStatus({ endpoint, setEndpoint, status = 'ok' }) {
  const [editing, setEditing] = React.useState(false);
  const [draft, setDraft] = React.useState(endpoint);
  // Live response time — pretend Floci is being pinged every 2s. Hovers around 24ms.
  const [ms, setMs] = React.useState(24);
  React.useEffect(() => {
    const i = setInterval(() => {
      // realistic jitter: 19–32ms, occasional 60ms spike
      const r = Math.random();
      const next = r < 0.04 ? Math.round(50 + Math.random() * 25)
                            : Math.round(19 + Math.random() * 13);
      setMs(next);
    }, 2200);
    return () => clearInterval(i);
  }, []);
  const [lastCheck, setLastCheck] = React.useState('just now');
  React.useEffect(() => {
    const i = setInterval(() => setLastCheck('just now'), 5000); return () => clearInterval(i);
  }, []);
  const commit = () => {
    if (draft && draft !== endpoint) {
      setEndpoint(draft);
      window.fciToast?.({ tone: 'ok', title: 'Endpoint updated', body: `Floci client will use ${draft}` });
    }
    setEditing(false);
  };
  return (
    <>
      <style>{__CONN_CSS}</style>
      <div className="fci-conn" data-status={status}>
        <span className="dot-wrap"><span className="dot" /></span>
        {editing ? (
          <input className="edit mono" autoFocus value={draft}
                 onChange={(e) => setDraft(e.target.value)}
                 onBlur={commit}
                 onKeyDown={(e) => { if (e.key === 'Enter') commit(); if (e.key === 'Escape') { setDraft(endpoint); setEditing(false);} }} />
        ) : (
          <>
            <span className="endpoint" onClick={() => setEditing(true)}>{endpoint}</span>
            <span className="endpoint-edit" onClick={() => setEditing(true)}><Icon name="settings" size={11} /></span>
          </>
        )}
        <span className="meta">
          <span className="normal"><b className="tabular">{ms}</b> ms</span>
          <span className="brag">24 ms · 40 MB · free forever</span>
        </span>
        <div className="fci-conn-pop">
          <div className="row"><span className="k">Status</span><span className="v ok">● Healthy</span></div>
          <div className="row"><span className="k">Response time</span><span className="v tabular">{ms} ms</span></div>
          <div className="row"><span className="k">Version</span><span className="v">v0.18.3</span></div>
          <div className="row"><span className="k">Endpoint</span><span className="v">{endpoint}</span></div>
          <div className="row"><span className="k">Last check</span><span className="v" style={{color:'var(--text-muted)'}}>{lastCheck}</span></div>
          <hr />
          <div className="brag">
            <Icon name="spark" size={12} style={{color:'var(--accent)'}} />
            <span>Cold start <b>24 ms</b> · image <b>40 MB</b> · free forever</span>
          </div>
        </div>
      </div>
    </>
  );
}

// ── Topbar ───────────────────────────────────────────────────────────────────
const __TOP_CSS = `
  .fci-top { display:flex; align-items:center; gap:10px; height: var(--topbar-h);
    padding: 0 18px; border-bottom:1px solid var(--border-soft);
    background: color-mix(in oklab, var(--bg) 60%, var(--surface));
    backdrop-filter: blur(8px); }
  .fci-bc { display:flex; align-items:center; gap:6px; flex:1; min-width:0; }
  .fci-bc-item { font-size:13px; color: var(--text-muted); cursor:default; padding:4px 6px; border-radius:5px; transition: background .12s, color .12s; }
  .fci-bc-item:hover { background: var(--surface-2); color: var(--text-1); }
  .fci-bc-item[data-current="1"] { color: var(--text); font-weight:600; }
  .fci-bc-sep { color: var(--text-faint); opacity:.7; }
  .fci-top-actions { display:flex; align-items:center; gap:8px; }
  .fci-top-search { display:flex; align-items:center; gap:8px; padding: 0 10px 0 9px; height: 30px;
    border-radius:8px; background: var(--surface); border:1px solid var(--border); color: var(--text-muted);
    font-size:12.5px; cursor:default; transition: background .12s, border-color .12s; min-width: 220px; }
  .fci-top-search:hover { background: var(--surface-2); border-color: var(--border-strong); }
  .fci-top-search .grow { flex:1; }
  .fci-region { display:flex; align-items:center; gap:6px; padding: 0 9px; height: 30px; border-radius:8px;
    background: var(--surface); border:1px solid var(--border); font:500 12.5px/1 "Geist"; cursor:default; transition: background .12s; }
  .fci-region:hover { background: var(--surface-2); }
  .fci-region .mono { font-size:11.5px; color: var(--text-muted); }
`;

function Topbar({ route, onNavigate, openPalette, endpoint, setEndpoint }) {
  const crumbs = useMemo(() => {
    const c = [{ label: 'Floci', page: 'dashboard' }];
    if (route.page === 'dashboard') c.push({ label: 'Dashboard', current: true });
    else if (route.page === 'service' && route.service === 's3') {
      c.push({ label: 'S3', page: 'service', service: 's3' });
      if (route.bucket) {
        c.push({ label: route.bucket, page: 'service', service: 's3', bucket: route.bucket });
        if (route.prefix) {
          const parts = route.prefix.split('/').filter(Boolean);
          parts.forEach((p, i) => {
            const sub = parts.slice(0, i + 1).join('/') + '/';
            c.push({ label: p, page: 'service', service: 's3', bucket: route.bucket, prefix: sub });
          });
        }
        c[c.length - 1].current = true;
      } else c[c.length - 1].current = true;
    }
    else if (route.page === 'service' && route.service === 'sqs') {
      c.push({ label: 'SQS', page: 'service', service: 'sqs' });
      if (route.queue) {
        c.push({ label: route.queue, current: true });
      } else c[c.length - 1].current = true;
    }
    else if (route.page === 'service') {
      const grp = SERVICE_GROUPS.find((g) => g.services.some((s) => s.id === route.service));
      const svc = grp?.services.find((s) => s.id === route.service);
      if (grp && svc) {
        c.push({ label: grp.label });
        c.push({ label: svc.name, current: true });
      } else {
        c.push({ label: route.service, current: true });
      }
    }
    return c;
  }, [route]);

  return (
    <>
      <style>{__TOP_CSS}</style>
      <div className="fci-top">
        <div className="fci-bc">
          {crumbs.map((c, i) => (
            <React.Fragment key={i}>
              {i > 0 && <span className="fci-bc-sep"><Icon name="chevright" size={12} /></span>}
              <span className="fci-bc-item" data-current={c.current ? 1 : 0}
                    onClick={() => !c.current && c.page && onNavigate({
                      page: c.page, service: c.service, bucket: c.bucket, prefix: c.prefix,
                    })}>
                {c.label}
              </span>
            </React.Fragment>
          ))}
        </div>
        <div className="fci-top-actions">
          <div className="fci-top-search" onClick={openPalette}>
            <Icon name="search" size={13} />
            <span className="grow">Search resources, actions…</span>
            <kbd>⌘</kbd><kbd>K</kbd>
          </div>
          <ConnectionStatus endpoint={endpoint} setEndpoint={setEndpoint} />
          <Tooltip content="Region (Floci runs all regions locally)">
            <div className="fci-region">
              <Icon name="globe" size={13} style={{color:'var(--text-muted)'}} />
              <span className="mono">us-east-1</span>
              <Icon name="chevdown" size={11} style={{color:'var(--text-muted)'}} />
            </div>
          </Tooltip>
          <Button variant="ghost" size="icon" aria-label="Settings"><Icon name="settings" size={15} /></Button>
        </div>
      </div>
    </>
  );
}
const { useMemo } = React;

// ── Command Palette ──────────────────────────────────────────────────────────
const __PAL_CSS = `
  .fci-pal { display:flex; flex-direction:column; max-height: 60vh; min-height: 380px; }
  .fci-pal-input-wrap { display:flex; align-items:center; gap:10px; padding: 12px 16px; border-bottom:1px solid var(--border-soft); }
  .fci-pal-input { flex:1; border:0; background:transparent; outline:none; font:500 15px/1.2 "Geist"; color:var(--text); padding: 4px 0; }
  .fci-pal-input::placeholder { color: var(--text-faint); }
  .fci-pal-list { flex:1; overflow-y:auto; padding: 6px; }
  .fci-pal-section { font-size:10.5px; font-weight:600; color: var(--text-muted); letter-spacing:.08em; text-transform:uppercase;
    padding: 10px 10px 6px; }
  .fci-pal-item { display:flex; align-items:center; gap:10px; padding: 8px 10px; border-radius:7px; cursor:default;
    color: var(--text-1); font-size:13px; }
  .fci-pal-item .meta { margin-left:auto; font-size:11.5px; color: var(--text-faint); }
  .fci-pal-item[data-active="1"] { background: var(--accent-soft); color: var(--accent-text); }
  .fci-pal-item[data-active="1"] .meta { color: var(--accent-text); opacity:.7; }
  .fci-pal-foot { padding: 10px 16px; border-top:1px solid var(--border-soft); display:flex; align-items:center; gap:14px;
    font-size:11.5px; color: var(--text-muted); }
  .fci-pal-foot kbd { margin-right:2px; }
  .fci-pal-foot span { display:inline-flex; align-items:center; gap:2px; }
  .fci-pal-empty { padding: 60px 16px; text-align:center; color: var(--text-muted); }
  .fci-pal-empty .big { font: 500 14px "Geist"; color: var(--text-1); margin-top:6px; }
  .fci-pal-empty .sm { font-size:12px; margin-top:4px; }
`;

function CommandPalette({ open, onClose, onNavigate, route }) {
  const [q, setQ] = React.useState('');
  const [active, setActive] = React.useState(0);

  // Build flat searchable items
  const items = React.useMemo(() => {
    const all = [];
    // Recent — last 10 buckets/queues, simulated
    const recent = [
      { id: 'r1', section: 'Recent', icon: 'bucket', name: 'analytics-staging-2025', meta: 'S3 bucket · 4d ago',
        nav: { page: 'service', service: 's3', bucket: 'analytics-staging-2025' } },
      { id: 'r2', section: 'Recent', icon: 'bucket', name: 'floci-images-dev', meta: 'S3 bucket · 1h ago',
        nav: { page: 'service', service: 's3', bucket: 'floci-images-dev' } },
      { id: 'r3', section: 'Recent', icon: 'queue', name: 'order-events.fifo', meta: 'SQS queue · 12m ago',
        nav: { page: 'service', service: 'sqs' } },
      { id: 'r4', section: 'Recent', icon: 'bucket', name: 'user-uploads-test', meta: 'S3 bucket · today',
        nav: { page: 'service', service: 's3', bucket: 'user-uploads-test' } },
    ];
    // Actions
    const actions = [
      { id: 'a1', section: 'Actions', icon: 'plus', name: 'Create bucket', meta: 'S3', shortcut: 'C',
        nav: { page: 'service', service: 's3', create: true } },
      { id: 'a2', section: 'Actions', icon: 'plus', name: 'Create queue', meta: 'SQS', nav: { page: 'service', service: 'sqs' } },
      { id: 'a3', section: 'Actions', icon: 'send', name: 'Send message', meta: 'SQS', nav: { page: 'service', service: 'sqs' } },
      { id: 'a4', section: 'Actions', icon: 'terminal', name: 'Get SDK snippet', meta: 'Floci endpoint',
        action: () => window.dispatchEvent(new CustomEvent('fci-open-sdk', { detail: { resource: 'endpoint' } })) },
      { id: 'a5', section: 'Actions', icon: 'refresh', name: 'Reset all data', meta: 'Floci · destructive' },
      { id: 'a6', section: 'Actions', icon: 'download', name: 'Download Docker compose', meta: 'Quickstart' },
    ];
    // Services
    const services = SERVICE_GROUPS.flatMap((g) => g.services.map((s) => ({
      id: 's_' + s.id, section: 'Services', icon: 'bucket', name: s.name, meta: g.label + (s.status === 'active' ? ' · Active' : ' · Coming soon'),
      nav: s.status === 'active' ? { page: 'service', service: s.id } : null,
      soon: s.status !== 'active',
    })));
    return [...recent, ...actions, ...services].map((it) => ({ ...it,
      icon: it.icon || (it.section === 'Services'
        ? (it.name === 'S3' ? 'bucket' : it.name.startsWith('SQS') ? 'queue' : 'group_other')
        : 'bolt') }));
  }, []);

  const filtered = React.useMemo(() => {
    if (!q) return items;
    const ql = q.toLowerCase();
    return items.filter((it) => it.name.toLowerCase().includes(ql) || (it.meta && it.meta.toLowerCase().includes(ql)));
  }, [items, q]);

  React.useEffect(() => { setActive(0); }, [q]);
  React.useEffect(() => { if (open) setQ(''); }, [open]);

  const run = (it) => {
    if (it.soon) { onNavigate({ page: 'service', service: it.id.replace(/^s_/, '') }); onClose(); return; }
    if (it.action) it.action();
    if (it.nav) onNavigate(it.nav);
    onClose();
  };

  React.useEffect(() => {
    if (!open) return;
    const k = (e) => {
      if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => Math.min(filtered.length - 1, a + 1)); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(0, a - 1)); }
      else if (e.key === 'Enter') { e.preventDefault(); if (filtered[active]) run(filtered[active]); }
    };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [open, filtered, active]);

  // Group rendering
  const grouped = React.useMemo(() => {
    const out = {}; filtered.forEach((it) => { (out[it.section] ||= []).push(it); });
    return out;
  }, [filtered]);

  return (
    <Dialog open={open} onClose={onClose} maxWidth={580}>
      <style>{__PAL_CSS}</style>
      <div className="fci-pal">
        <div className="fci-pal-input-wrap">
          <Icon name="search" size={16} style={{color:'var(--text-muted)'}} />
          <input className="fci-pal-input" autoFocus placeholder="Search resources, services, actions…"
                 value={q} onChange={(e) => setQ(e.target.value)} />
          <kbd>ESC</kbd>
        </div>
        <div className="fci-pal-list">
          {filtered.length === 0 ? (
            <div className="fci-pal-empty">
              <Icon name="search" size={20} style={{margin:'0 auto', color:'var(--text-faint)'}} />
              <div className="big">No results for “{q}”</div>
              <div className="sm">Try a service, action, or recent resource name.</div>
            </div>
          ) : (
            ['Recent', 'Actions', 'Services'].map((sect) => grouped[sect] && (
              <React.Fragment key={sect}>
                <div className="fci-pal-section">{sect}</div>
                {grouped[sect].map((it) => {
                  const flatIdx = filtered.indexOf(it);
                  return (
                    <div key={it.id} className="fci-pal-item" data-active={flatIdx === active ? 1 : 0}
                         onMouseEnter={() => setActive(flatIdx)} onClick={() => run(it)}>
                      <Icon name={it.icon} size={15} />
                      <span>{it.name}</span>
                      <span className="meta">{it.meta}{it.shortcut ? ` · ⌘${it.shortcut}` : ''}</span>
                    </div>
                  );
                })}
              </React.Fragment>
            ))
          )}
        </div>
        <div className="fci-pal-foot">
          <span><kbd>↑</kbd><kbd>↓</kbd>navigate</span>
          <span><kbd>↵</kbd>open</span>
          <span><kbd>ESC</kbd>close</span>
          <span style={{marginLeft:'auto', display:'flex', alignItems:'center', gap:6}}>
            <Icon name="spark" size={11} style={{color:'var(--accent)'}}/>
            <span style={{color:'var(--accent-text)'}}>Powered by Floci local</span>
          </span>
        </div>
      </div>
    </Dialog>
  );
}

Object.assign(window, { SERVICE_GROUPS, Sidebar, Topbar, CommandPalette });
