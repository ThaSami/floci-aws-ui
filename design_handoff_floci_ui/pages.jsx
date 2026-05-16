// pages.jsx — Dashboard + S3 bucket list (+ empty-state variants)

// ── Page header ──────────────────────────────────────────────────────────────
const __PAGE_CSS = `
  .fci-pg { max-width: var(--content-max); margin: 0 auto; padding: 24px 28px 80px; }
  .fci-pg-hd { display:flex; align-items:flex-start; gap:20px; padding-bottom: 18px; }
  .fci-pg-hd h1 { font: 600 22px/1.2 "Geist"; letter-spacing:-.015em; color: var(--text); margin: 0; }
  .fci-pg-hd p { font: 13.5px/1.5 "Geist"; color: var(--text-muted); margin: 4px 0 0; max-width: 60ch; }
  .fci-pg-hd .actions { margin-left:auto; display:flex; align-items:center; gap:8px; }
  .fci-pg-section-h { display:flex; align-items:center; gap:8px; margin: 28px 0 12px; }
  .fci-pg-section-h h2 { font: 600 14px/1.2 "Geist"; letter-spacing:-.005em; color: var(--text); margin: 0; }
  .fci-pg-section-h .count { font: 12px/1 "Geist"; color: var(--text-muted); font-variant-numeric: tabular-nums;
    background: var(--surface-3); padding: 2px 7px; border-radius: 99px; }
`;

// ─────────────────────────────────────────────────────────────────────────────
// DASHBOARD
// ─────────────────────────────────────────────────────────────────────────────
const __DASH_CSS = `
  .fci-dash { display:grid; grid-template-columns: minmax(0, 1fr) 320px; gap: 20px; margin-top: 8px; }
  @media (max-width: 1100px) { .fci-dash { grid-template-columns: 1fr; } }

  /* Hero stat card — the screenshot moment */
  .fci-hero { position:relative; padding: 22px 24px 20px; border-radius: var(--radius-xl);
    background:
      radial-gradient(800px 240px at 100% 0%, color-mix(in oklab, var(--accent) 25%, transparent), transparent 60%),
      radial-gradient(500px 200px at 0% 100%, color-mix(in oklab, var(--accent) 14%, transparent), transparent 60%),
      var(--surface);
    border:1px solid var(--border); box-shadow: var(--shadow-2); overflow:hidden; }
  .fci-hero::before { content:''; position:absolute; inset:0; background-image:
      linear-gradient(to right, color-mix(in oklab, var(--accent) 6%, transparent) 1px, transparent 1px),
      linear-gradient(to bottom, color-mix(in oklab, var(--accent) 6%, transparent) 1px, transparent 1px);
    background-size: 28px 28px; pointer-events:none;
    mask-image: radial-gradient(500px 200px at 100% 0%, black, transparent 70%); }
  .fci-hero-top { display:flex; align-items:center; gap:10px; position:relative; }
  .fci-hero-top .label { font: 600 11px/1 "Geist"; letter-spacing:.1em; text-transform:uppercase; color: var(--accent-text); }
  .fci-hero-top .live { display:inline-flex; align-items:center; gap:5px; color: var(--ok); font-size: 11.5px; font-weight:500; }
  .fci-hero-big { font: 600 56px/1 "Geist"; letter-spacing:-.03em; color: var(--text); margin: 12px 0 8px;
    font-variant-numeric: tabular-nums; position:relative; display:flex; align-items:baseline; gap: 8px; }
  .fci-hero-big .unit { font: 500 18px/1 "Geist"; color: var(--text-muted); letter-spacing:-.01em; }
  .fci-hero-sub { color: var(--text-muted); font-size:13px; position:relative; max-width: 55ch; }
  .fci-hero-sub b { color: var(--text); font-weight:600; }
  .fci-hero-spark { position:absolute; right: 24px; top: 22px; bottom: 22px; width: 220px; opacity:.55; pointer-events:none; }

  /* Resource overview tiles */
  .fci-tiles { display:grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-top: 16px; }
  @media (max-width: 1100px) { .fci-tiles { grid-template-columns: repeat(2, 1fr); } }
  .fci-tile { padding: 14px; border-radius: 10px; background: var(--surface); border:1px solid var(--border-soft); box-shadow: var(--shadow-1);
    cursor:default; transition: transform .15s, box-shadow .15s, border-color .15s; }
  .fci-tile:hover { transform: translateY(-1px); box-shadow: var(--shadow-2); border-color: var(--border); }
  .fci-tile-h { display:flex; align-items:center; gap:8px; color: var(--text-muted); }
  .fci-tile-h .icon-wrap { width:22px; height:22px; border-radius: 6px; display:flex; align-items:center; justify-content:center;
    background: var(--surface-3); color: var(--text-1); }
  .fci-tile-h .label { font: 500 12.5px/1 "Geist"; color: var(--text-1); }
  .fci-tile-v { font: 600 24px/1.1 "Geist"; letter-spacing:-.015em; margin-top:8px; color: var(--text);
    font-variant-numeric: tabular-nums; display:flex; align-items:baseline; gap:6px; }
  .fci-tile-v .delta { font: 500 11.5px/1 "Geist"; color: var(--text-muted); letter-spacing:0; }
  .fci-tile-v .delta.up { color: var(--ok); }
  .fci-tile-sub { font-size:11.5px; color: var(--text-faint); margin-top: 6px; }

  /* What is Floci */
  .fci-whatis { padding: 18px; border-radius: var(--radius-lg); background: var(--surface); border:1px solid var(--border-soft);
    box-shadow: var(--shadow-1); margin-top: 16px; }
  .fci-whatis-h { display:flex; align-items:center; gap:10px; }
  .fci-whatis-h h3 { font: 600 14px/1 "Geist"; margin: 0; letter-spacing:-.005em; }
  .fci-whatis p { font: 13px/1.5 "Geist"; color: var(--text-muted); margin: 10px 0 12px; max-width: 65ch; }
  .fci-quickstart { background: var(--bg-sunken); border:1px solid var(--border-soft); border-radius: 8px; padding: 10px 12px;
    font: 12.5px/1.6 "JetBrains Mono", ui-monospace, monospace; color: var(--text); position:relative; }
  .fci-quickstart .prompt { color: var(--text-faint); user-select: none; margin-right: 8px; }
  .fci-quickstart .copy { position:absolute; top:6px; right:6px; }
  .fci-quickstart .comment { color: var(--text-faint); }

  /* Suggested actions */
  .fci-actions { display:grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-top: 16px; }
  @media (max-width: 700px) { .fci-actions { grid-template-columns: 1fr; } }
  .fci-action { display:flex; gap:12px; padding: 14px; border-radius: 10px; background: var(--surface); border:1px solid var(--border-soft);
    cursor:default; transition: transform .15s, border-color .15s, box-shadow .15s; }
  .fci-action:hover { transform: translateY(-1px); border-color: var(--border); box-shadow: var(--shadow-2); }
  .fci-action .ico { width:34px; height:34px; flex-shrink:0; border-radius: 8px; display:flex; align-items:center; justify-content:center;
    background: var(--accent-soft); color: var(--accent-text); border:1px solid var(--accent-soft-border); }
  .fci-action h4 { font: 600 13px/1.2 "Geist"; margin:0; color: var(--text); }
  .fci-action p { font: 12.5px/1.4 "Geist"; color: var(--text-muted); margin: 3px 0 8px; }

  /* Right column: endpoint + activity */
  .fci-side { display:flex; flex-direction:column; gap: 14px; }
  .fci-endpoint { padding: 14px 16px; border-radius: var(--radius-lg); background: var(--surface);
    border:1px solid var(--border-soft); box-shadow: var(--shadow-1); }
  .fci-endpoint h3 { font: 600 12px/1 "Geist"; letter-spacing:.04em; text-transform:uppercase; color: var(--text-muted); margin: 0; }
  .fci-endpoint .url { font: 500 14px/1.2 "JetBrains Mono", ui-monospace, monospace; color: var(--text); margin: 8px 0 6px;
    word-break: break-all; }
  .fci-endpoint .grid { display:grid; grid-template-columns: 1fr 1fr; gap: 8px 12px; margin-top: 10px; padding-top: 10px; border-top:1px solid var(--border-soft); }
  .fci-endpoint .grid .k { font-size:11px; color: var(--text-muted); letter-spacing:.04em; text-transform:uppercase; }
  .fci-endpoint .grid .v { font: 500 13px/1.2 "Geist"; color: var(--text); font-variant-numeric: tabular-nums; margin-top:2px; display:flex; align-items:center; gap:6px; }

  .fci-activity { padding: 14px 0 4px; border-radius: var(--radius-lg); background: var(--surface);
    border:1px solid var(--border-soft); box-shadow: var(--shadow-1); }
  .fci-activity h3 { font: 600 13px/1 "Geist"; color: var(--text); margin: 0; padding: 0 16px 10px; display:flex; align-items:center; justify-content:space-between; }
  .fci-activity h3 .live { display:inline-flex; align-items:center; gap:5px; font: 500 11px/1 "Geist"; color: var(--ok); }
  .fci-activity-item { display:grid; grid-template-columns: 56px 1fr auto; align-items:center; gap: 10px;
    padding: 7px 16px; border-top:1px solid var(--border-soft); transition: background .12s; }
  .fci-activity-item:hover { background: var(--surface-2); }
  .fci-activity-item .method { font: 600 10.5px/1 "JetBrains Mono", monospace; letter-spacing:.04em; padding: 3px 5px; border-radius: 4px;
    text-align:center; background: var(--surface-3); color: var(--text-1); }
  .fci-activity-item .method[data-m="POST"]   { background: color-mix(in oklab, var(--info) 18%, var(--surface-3)); color: color-mix(in oklab, var(--info) 60%, var(--text)); }
  .fci-activity-item .method[data-m="GET"]    { background: color-mix(in oklab, var(--ok) 18%, var(--surface-3));   color: color-mix(in oklab, var(--ok) 60%, var(--text)); }
  .fci-activity-item .method[data-m="DELETE"] { background: color-mix(in oklab, var(--err) 18%, var(--surface-3));  color: var(--err); }
  .fci-activity-item .method[data-m="PUT"]    { background: color-mix(in oklab, var(--warn) 18%, var(--surface-3)); color: color-mix(in oklab, var(--warn) 50%, var(--text)); }
  .fci-activity-item .path { font: 12px/1.3 "JetBrains Mono", monospace; color: var(--text-1); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; min-width:0; }
  .fci-activity-item .ms { font: 11.5px/1 "Geist"; color: var(--text-muted); font-variant-numeric: tabular-nums; }
`;

// Spark line from a fixed data series — drawn as SVG path.
function Sparkline({ data, color = 'var(--accent)' }) {
  const w = 220, h = 60, pad = 4;
  const max = Math.max(...data), min = Math.min(...data);
  const range = Math.max(1, max - min);
  const pts = data.map((v, i) => {
    const x = pad + (i / (data.length - 1)) * (w - pad * 2);
    const y = h - pad - ((v - min) / range) * (h - pad * 2);
    return [x, y];
  });
  const linePath = pts.map(([x, y], i) => (i === 0 ? `M${x} ${y}` : `L${x} ${y}`)).join(' ');
  const areaPath = `${linePath} L${pts[pts.length-1][0]} ${h} L${pts[0][0]} ${h} Z`;
  return (
    <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" style={{width:'100%', height:'100%'}}>
      <defs>
        <linearGradient id="spk" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%"  stopColor={color} stopOpacity=".35" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={areaPath} fill="url(#spk)" />
      <path d={linePath} fill="none" stroke={color} strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}

// Synthetic activity feed
const ACTIVITY_FEED = [
  { method: 'GET',    path: '/?list-buckets', service: 's3',  ms: 22 },
  { method: 'POST',   path: '/000000000000/order-events.fifo', service: 'sqs', ms: 18 },
  { method: 'PUT',    path: '/floci-images-dev/screenshot.png', service: 's3', ms: 41 },
  { method: 'GET',    path: '/floci-images-dev/?prefix=avatars/', service: 's3', ms: 17 },
  { method: 'POST',   path: '/000000000000/order-events.fifo', service: 'sqs', ms: 14 },
  { method: 'DELETE', path: '/user-uploads-test/tmp/log-2024-08.gz', service: 's3', ms: 12 },
  { method: 'GET',    path: '/000000000000/order-events.fifo?Action=ReceiveMessage', service: 'sqs', ms: 9 },
  { method: 'GET',    path: '/analytics-staging-2025/?max-keys=1000', service: 's3', ms: 28 },
  { method: 'PUT',    path: '/analytics-staging-2025/events/2025-10-12.parquet', service: 's3', ms: 56 },
  { method: 'POST',   path: '/000000000000/order-events-dlq', service: 'sqs', ms: 11 },
];

function Dashboard({ onNavigate, openSdk }) {
  // Simulated request counter — counts up
  const [reqs, setReqs] = React.useState(4521);
  React.useEffect(() => {
    const t = setInterval(() => setReqs((r) => r + Math.floor(1 + Math.random() * 3)), 1400);
    return () => clearInterval(t);
  }, []);

  return (
    <>
      <style>{__PAGE_CSS}</style>
      <style>{__DASH_CSS}</style>
      <div className="fci-pg fci-page">
        <div className="fci-pg-hd">
          <div>
            <h1>Welcome back</h1>
            <p>Your local AWS, running on <span className="mono" style={{color:'var(--text-1)'}}>http://localhost:4566</span>. Two services active, 43 on the way.</p>
          </div>
          <div className="actions">
            <Button variant="ghost" icon="terminal" onClick={() => openSdk({ kind: 'endpoint' })}>SDK snippet</Button>
            <Button variant="primary" icon="plus" onClick={() => onNavigate({ page: 'service', service: 's3' })}>Create bucket</Button>
          </div>
        </div>

        <div className="fci-dash">
          <div>
            {/* Hero */}
            <div className="fci-hero">
              <div className="fci-hero-top">
                <span className="label">Today</span>
                <span className="live"><StatusDot status="ok" size={6} pulse /> Live</span>
              </div>
              <div className="fci-hero-big">
                <span>{reqs.toLocaleString()}</span>
                <span className="unit">requests served</span>
              </div>
              <div className="fci-hero-sub">
                Cold start <b>24 ms</b> · image <b>40 MB</b> · <b>free forever</b>.
                <br />Floci handled every one of these locally — no cloud, no surprise bill.
              </div>
              <div className="fci-hero-spark">
                <Sparkline data={[12,18,15,22,19,28,25,34,31,42,38,55,48,62,58,71,67,80,76,92,88]} />
              </div>
            </div>

            {/* Tiles */}
            <div className="fci-tiles">
              <div className="fci-tile" onClick={() => onNavigate({ page: 'service', service: 's3' })}>
                <div className="fci-tile-h"><span className="icon-wrap"><Icon name="bucket" size={13} /></span><span className="label">Buckets</span></div>
                <div className="fci-tile-v"><span>12</span><span className="delta up">+2 today</span></div>
                <div className="fci-tile-sub">S3 · across all regions</div>
              </div>
              <div className="fci-tile" onClick={() => onNavigate({ page: 'service', service: 'sqs' })}>
                <div className="fci-tile-h"><span className="icon-wrap"><Icon name="queue" size={13} /></span><span className="label">Queues</span></div>
                <div className="fci-tile-v"><span>7</span><span className="delta">3 FIFO</span></div>
                <div className="fci-tile-sub">SQS · 0 in DLQ</div>
              </div>
              <div className="fci-tile">
                <div className="fci-tile-h"><span className="icon-wrap"><Icon name="archive" size={13} /></span><span className="label">Objects</span></div>
                <div className="fci-tile-v"><span>48,217</span><span className="delta up">+1.4k</span></div>
                <div className="fci-tile-sub">412 MB total</div>
              </div>
              <div className="fci-tile">
                <div className="fci-tile-h"><span className="icon-wrap"><Icon name="send" size={13} /></span><span className="label">Messages</span></div>
                <div className="fci-tile-v"><span>1,284</span><span className="delta">23 in-flight</span></div>
                <div className="fci-tile-sub">last 24 h</div>
              </div>
            </div>

            {/* What is Floci */}
            <div className="fci-whatis">
              <div className="fci-whatis-h">
                <Icon name="info" size={14} style={{color:'var(--accent)'}} />
                <h3>New to Floci?</h3>
                <Badge tone="ghost" size="sm" style={{marginLeft:'auto'}}>First-run</Badge>
              </div>
              <p>
                Floci is an open-source AWS emulator you run locally — drop it into your dev loop, point your SDK at <span className="mono" style={{color:'var(--text-1)'}}>localhost:4566</span>, and your code talks to a real-ish S3 and SQS. One Docker image, no cloud account, no bill.
              </p>
              <div className="fci-quickstart">
                <Button variant="default" size="sm" className="copy" icon="copy"
                        onClick={() => { navigator.clipboard?.writeText('docker run -p 4566:4566 floci/floci:latest'); window.fciToast?.({ tone: 'ok', title: 'Copied', body: 'Quickstart command copied' }); }}>
                  Copy
                </Button>
                <div><span className="comment"># Run Floci locally — 24ms cold start</span></div>
                <div><span className="prompt">$</span>docker run -p 4566:4566 floci/floci:latest</div>
              </div>
            </div>

            {/* Suggested actions */}
            <div className="fci-pg-section-h">
              <h2>Try this next</h2>
            </div>
            <div className="fci-actions">
              <div className="fci-action" onClick={() => onNavigate({ page: 'service', service: 's3', create: true })}>
                <div className="ico"><Icon name="bucket" size={17} /></div>
                <div>
                  <h4>Create your first bucket</h4>
                  <p>Drop in objects, generate presigned URLs, preview them right here.</p>
                  <Button variant="outline" size="sm" iconRight="arrowright">Open S3</Button>
                </div>
              </div>
              <div className="fci-action" onClick={() => onNavigate({ page: 'service', service: 'sqs' })}>
                <div className="ico"><Icon name="send" size={17} /></div>
                <div>
                  <h4>Send a test message</h4>
                  <p>Spin up a queue, fire a message, peek the body — without leaving the laptop.</p>
                  <Button variant="outline" size="sm" iconRight="arrowright">Open SQS</Button>
                </div>
              </div>
            </div>
          </div>

          {/* Right column */}
          <div className="fci-side">
            <div className="fci-endpoint">
              <h3>Endpoint</h3>
              <div className="url">http://localhost:4566</div>
              <Button variant="ghost" size="sm" icon="terminal" onClick={() => openSdk({ kind: 'endpoint' })}>
                Get SDK snippet
              </Button>
              <div className="grid">
                <div><div className="k">Version</div><div className="v">v0.18.3</div></div>
                <div><div className="k">Uptime</div><div className="v tabular">2d 14h</div></div>
                <div><div className="k">Region</div><div className="v">us-east-1</div></div>
                <div><div className="k">Latency</div><div className="v"><StatusDot status="ok" size={6} pulse /><span className="tabular">24 ms</span></div></div>
              </div>
            </div>

            <div className="fci-activity">
              <h3>
                <span>Recent activity</span>
                <span className="live"><StatusDot status="ok" size={5} pulse /> Live</span>
              </h3>
              {ACTIVITY_FEED.map((a, i) => (
                <div key={i} className="fci-activity-item">
                  <span className="method" data-m={a.method}>{a.method}</span>
                  <span className="path">{a.path}</span>
                  <span className="ms">{a.ms} ms</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// S3 BUCKET LIST
// ─────────────────────────────────────────────────────────────────────────────
const __VIEW_TOGGLE_CSS = `
  .fci-vt { display:inline-flex; align-items:center; padding: 2px; height:32px; border-radius: 8px;
    background: var(--surface-3); border:1px solid var(--border-soft); }
  .fci-vt button { -webkit-appearance:none; appearance:none; height: 26px; padding: 0 10px; border:0;
    background: transparent; color: var(--text-muted); font: 500 12px/1 "Geist"; border-radius: 6px; cursor:default;
    display:inline-flex; align-items:center; gap:6px; transition: background .12s, color .12s, box-shadow .12s; }
  .fci-vt button:hover { color: var(--text-1); }
  .fci-vt button[data-on="1"] { background: var(--elevated); color: var(--text); box-shadow: var(--shadow-1); }
  .fci-vt .demo { font-size: 10px; padding: 1px 5px; border-radius: 4px; background: var(--accent-soft);
    color: var(--accent-text); letter-spacing: .04em; text-transform:uppercase; font-weight:600; }
`;
function ViewToggle({ value, onChange }) {
  return (
    <>
      <style>{__VIEW_TOGGLE_CSS}</style>
      <div className="fci-vt" role="tablist" aria-label="View">
        <button data-on={value === 'populated' ? 1 : 0} onClick={() => onChange('populated')}>
          With buckets
        </button>
        <button data-on={value === 'empty' ? 1 : 0} onClick={() => onChange('empty')}>
          Empty state <span className="demo">demo</span>
        </button>
      </div>
    </>
  );
}

const __S3_CSS = `
  .fci-toolbar { display:flex; align-items:center; gap:10px; padding: 10px 0 14px; }
  .fci-toolbar .search { display:flex; align-items:center; gap:6px; height:32px; padding: 0 10px 0 9px;
    border-radius: 7px; background: var(--surface); border:1px solid var(--border); min-width: 280px; }
  .fci-toolbar .search input { flex:1; border:0; outline:none; background:transparent; font:13px/1 "Geist"; color: var(--text); }
  .fci-toolbar .search input::placeholder { color: var(--text-faint); }
  .fci-toolbar .grow { flex:1; }

  .fci-table-wrap { border:1px solid var(--border-soft); border-radius: var(--radius-lg); background: var(--surface);
    box-shadow: var(--shadow-1); overflow:hidden; }
  .fci-table { width:100%; border-collapse: collapse; }
  .fci-table thead th { font: 500 11px/1 "Geist"; color: var(--text-muted); letter-spacing:.04em; text-transform:uppercase;
    text-align:left; padding: 10px var(--row-pad-x); border-bottom:1px solid var(--border-soft);
    background: var(--surface-2); user-select:none; }
  .fci-table thead th .sort { display:inline-flex; align-items:center; gap:4px; cursor:default; }
  .fci-table thead th .sort:hover { color: var(--text-1); }
  .fci-table tbody td { padding: 0 var(--row-pad-x); height: var(--row-h); border-bottom:1px solid var(--border-soft);
    font:13px/1.2 "Geist"; color: var(--text); white-space:nowrap; }
  .fci-table tbody tr { transition: background .1s, transform .1s; cursor:default; }
  .fci-table tbody tr:hover { background: var(--surface-2); }
  .fci-table tbody tr:hover .row-actions { opacity:1; transform:none; }
  .fci-table tbody tr:last-child td { border-bottom:0; }
  .fci-table .name { font-weight:500; display:flex; align-items:center; gap:9px; }
  .fci-table .name .ico { color: var(--accent); display:inline-flex; }
  .fci-table .name a { color: var(--text); }
  .fci-table .name a:hover { color: var(--accent-text); }
  .fci-table .muted { color: var(--text-muted); font-variant-numeric: tabular-nums; }
  .fci-table .right { text-align:right; }
  .fci-table .row-actions { opacity:0; transform: translateX(4px); transition: opacity .12s, transform .12s;
    display:inline-flex; align-items:center; gap:2px; }
  .fci-table tbody td:last-child { padding-right: 10px; }

  .fci-table-ft { padding: 10px 14px; display:flex; align-items:center; justify-content:space-between;
    color: var(--text-muted); font-size:12px; border-top:1px solid var(--border-soft); background: var(--bg-sunken); }
`;

const SAMPLE_BUCKETS = [
  { name: 'floci-images-dev',         region: 'us-east-1',     created: '2025-10-21', objects: 1248,  sizeMB: 84.2 },
  { name: 'analytics-staging-2025',   region: 'us-east-1',     created: '2025-09-04', objects: 8740,  sizeMB: 312.4 },
  { name: 'user-uploads-test',        region: 'us-east-1',     created: '2025-10-29', objects: 142,   sizeMB: 6.1 },
  { name: 'terraform-state-local',    region: 'us-east-1',     created: '2025-07-12', objects: 18,    sizeMB: 0.14 },
  { name: 'log-archive-2024',         region: 'us-west-2',     created: '2024-12-30', objects: 34218, sizeMB: 1845.7 },
  { name: 'preview-thumbnails',       region: 'eu-west-1',     created: '2025-10-12', objects: 962,   sizeMB: 32.8 },
  { name: 'auth-service-secrets',     region: 'us-east-1',     created: '2025-08-18', objects: 9,     sizeMB: 0.04 },
  { name: 'invoice-pdfs-q3',          region: 'us-east-1',     created: '2025-09-30', objects: 481,   sizeMB: 124.9 },
  { name: 'video-encodes-tmp',        region: 'us-east-1',     created: '2025-10-30', objects: 22,    sizeMB: 1024.1 },
  { name: 'cdn-static',               region: 'us-east-1',     created: '2025-05-04', objects: 1822,  sizeMB: 96.4 },
  { name: 'backups-postgres',         region: 'us-east-1',     created: '2025-06-22', objects: 67,    sizeMB: 412.0 },
  { name: 'frontend-build-artifacts', region: 'us-east-1',     created: '2025-10-31', objects: 308,   sizeMB: 22.7 },
];

function fmtSize(mb) {
  if (mb < 1) return (mb * 1024).toFixed(1) + ' KB';
  if (mb < 1024) return mb.toFixed(1) + ' MB';
  return (mb / 1024).toFixed(2) + ' GB';
}
function fmtNum(n) { return n.toLocaleString(); }
function fmtDate(s) {
  const d = new Date(s + 'T12:00:00Z');
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

function S3BucketList({ onNavigate, openSdk, isEmpty: emptyProp = false }) {
  const [search, setSearch] = React.useState('');
  const [sort, setSort] = React.useState({ key: 'created', dir: 'desc' });
  const [creating, setCreating] = React.useState(false);
  const [isEmpty, setIsEmpty] = React.useState(emptyProp);
  React.useEffect(() => { setIsEmpty(emptyProp); }, [emptyProp]);

  const data = isEmpty ? [] : SAMPLE_BUCKETS;
  const filtered = data.filter((b) => !search || b.name.toLowerCase().includes(search.toLowerCase()));
  const sorted = [...filtered].sort((a, b) => {
    let av = a[sort.key], bv = b[sort.key];
    if (typeof av === 'string') { return sort.dir === 'asc' ? av.localeCompare(bv) : bv.localeCompare(av); }
    return sort.dir === 'asc' ? av - bv : bv - av;
  });

  const toggleSort = (k) => setSort((s) => s.key === k ? ({ key: k, dir: s.dir === 'asc' ? 'desc' : 'asc' }) : ({ key: k, dir: 'asc' }));
  const SortArrow = ({ k }) => sort.key === k ? <Icon name={sort.dir === 'asc' ? 'arrowup' : 'arrowdown'} size={11} /> : null;

  return (
    <>
      <style>{__PAGE_CSS}</style>
      <style>{__S3_CSS}</style>
      <div className="fci-pg fci-page">
        <div className="fci-pg-hd">
          <div>
            <h1 style={{display:'flex', alignItems:'center', gap:10}}>
              <Icon name="bucket" size={20} style={{color:'var(--accent)'}} />
              S3
              <Badge tone="ok" size="sm" dot="ok">Active</Badge>
            </h1>
            <p>Object storage. Buckets are flat namespaces — Floci serves them at <span className="mono" style={{color:'var(--text-1)'}}>{`http://<bucket>.s3.localhost:4566/<key>`}</span> and path-style.</p>
          </div>
          <div className="actions">
            <ViewToggle value={isEmpty ? 'empty' : 'populated'} onChange={(v) => setIsEmpty(v === 'empty')} />
            <Button variant="ghost" icon="refresh" aria-label="Refresh" />
            <Button variant="ghost" icon="terminal" onClick={() => openSdk({ kind: 's3-bucket', bucket: SAMPLE_BUCKETS[0]?.name || 'my-bucket' })}>SDK snippet</Button>
            <Button variant="primary" icon="plus" onClick={() => setCreating(true)}>Create bucket</Button>
          </div>
        </div>

        {/* Toolbar */}
        {!isEmpty && (
          <div className="fci-toolbar">
            <div className="search">
              <Icon name="search" size={13} style={{color:'var(--text-muted)'}} />
              <input placeholder="Filter buckets by name…" value={search} onChange={(e) => setSearch(e.target.value)} />
              {search && <Icon name="x" size={13} style={{color:'var(--text-faint)', cursor:'default'}} onClick={() => setSearch('')} />}
            </div>
            <Button variant="ghost" icon="filter">Region: All</Button>
            <div className="grow" />
            <span style={{fontSize:12, color:'var(--text-muted)'}}><span className="tabular">{filtered.length}</span> of <span className="tabular">{data.length}</span></span>
          </div>
        )}

        {isEmpty ? (
          <EmptyBuckets onCreate={() => setCreating(true)} />
        ) : (
          <div className="fci-table-wrap">
            <table className="fci-table">
              <thead>
                <tr>
                  <th><span className="sort" onClick={() => toggleSort('name')}>Name <SortArrow k="name" /></span></th>
                  <th><span className="sort" onClick={() => toggleSort('region')}>Region <SortArrow k="region" /></span></th>
                  <th><span className="sort" onClick={() => toggleSort('created')}>Created <SortArrow k="created" /></span></th>
                  <th className="right"><span className="sort" onClick={() => toggleSort('objects')}>Objects <SortArrow k="objects" /></span></th>
                  <th className="right"><span className="sort" onClick={() => toggleSort('sizeMB')}>Size <SortArrow k="sizeMB" /></span></th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {sorted.map((b) => (
                  <tr key={b.name}>
                    <td>
                      <div className="name">
                        <span className="ico"><Icon name="bucket" size={14} /></span>
                        <a href="#" onClick={(e) => { e.preventDefault(); onNavigate({ page: 'service', service: 's3', bucket: b.name }); }}>{b.name}</a>
                      </div>
                    </td>
                    <td><span className="mono muted">{b.region}</span></td>
                    <td className="muted">{fmtDate(b.created)}</td>
                    <td className="right muted">{fmtNum(b.objects)}</td>
                    <td className="right muted">{fmtSize(b.sizeMB)}</td>
                    <td className="right">
                      <span className="row-actions">
                        <Tooltip content="SDK snippet"><Button variant="ghost" size="icon-sm" onClick={() => openSdk({ kind: 's3-bucket', bucket: b.name })}><Icon name="terminal" size={13} /></Button></Tooltip>
                        <Tooltip content="Copy URL"><Button variant="ghost" size="icon-sm" onClick={() => { navigator.clipboard?.writeText(`http://localhost:4566/${b.name}`); window.fciToast?.({ tone: 'ok', title: 'URL copied' }); }}><Icon name="link" size={13} /></Button></Tooltip>
                        <Tooltip content="More"><Button variant="ghost" size="icon-sm"><Icon name="more" size={13} /></Button></Tooltip>
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="fci-table-ft">
              <span><span className="tabular">{sorted.length}</span> buckets · {fmtSize(sorted.reduce((a, b) => a + b.sizeMB, 0))} total</span>
              <span style={{display:'flex', alignItems:'center', gap:6}}>
                <kbd>↑</kbd><kbd>↓</kbd> navigate &nbsp; <kbd>↵</kbd> open
              </span>
            </div>
          </div>
        )}

        <CreateBucketDialog open={creating} onClose={() => setCreating(false)} />
      </div>
    </>
  );
}

// ── Empty state ──────────────────────────────────────────────────────────────
const __EMPTY_CSS = `
  .fci-empty { position:relative; padding: 96px 32px 88px; border-radius: var(--radius-xl);
    background:
      radial-gradient(700px 320px at 50% 0%, color-mix(in oklab, var(--accent) 20%, transparent), transparent 70%),
      radial-gradient(500px 240px at 50% 100%, color-mix(in oklab, var(--accent) 9%, transparent), transparent 70%),
      var(--surface);
    border:1px solid var(--border-soft); box-shadow: var(--shadow-2); overflow:hidden; text-align:center; }
  .fci-empty::before { content:''; position:absolute; inset:0; pointer-events:none;
    background-image:
      linear-gradient(to right, color-mix(in oklab, var(--accent) 8%, transparent) 1px, transparent 1px),
      linear-gradient(to bottom, color-mix(in oklab, var(--accent) 8%, transparent) 1px, transparent 1px);
    background-size: 32px 32px;
    mask-image: radial-gradient(420px 220px at 50% 0%, black 30%, transparent 75%); }
  .fci-empty .glyph { position:relative; width:72px; height:72px; margin: 0 auto 22px; border-radius: 18px;
    background: var(--elevated); border:1px solid var(--border); display:flex; align-items:center; justify-content:center;
    color: var(--accent); box-shadow: var(--shadow-3); }
  .fci-empty .glyph::after { content:''; position:absolute; inset:-1px; border-radius: 18px;
    box-shadow: 0 0 60px 12px color-mix(in oklab, var(--accent) 22%, transparent); pointer-events:none; z-index:-1; }
  .fci-empty h2 { font: 600 32px/1.1 "Geist"; letter-spacing:-.022em; margin: 0 0 12px; color: var(--text); position:relative; }
  .fci-empty p  { font: 15px/1.55 "Geist"; color: var(--text-muted); margin: 0 auto 26px; max-width: 50ch; position:relative; }
  .fci-empty .cta { display:inline-flex; gap:8px; position:relative; }
  .fci-empty .cli { display:flex; align-items:center; justify-content:center; gap:10px; margin: 26px auto 0; max-width: 480px;
    padding: 10px 14px; border-radius: 10px; background: var(--bg-sunken); border:1px solid var(--border-soft);
    font: 12.5px/1 "JetBrains Mono", ui-monospace, monospace; color: var(--text-1); position:relative; }
  .fci-empty .cli .label { font: 500 10.5px/1 "Geist"; color: var(--text-muted); letter-spacing:.08em; text-transform:uppercase; }
  .fci-empty .cli .copy-mini { background: transparent; border: 0; color: var(--text-muted); }
  .fci-empty .cli .copy-mini:hover { color: var(--text); }
`;

function EmptyBuckets({ onCreate }) {
  return (
    <EmptyState
      icon="bucket"
      title="No buckets here yet"
      description="Create your first bucket to start storing objects. Floci's S3 accepts every standard SDK and CLI flag — nothing here is fake."
      primaryAction={{ label: 'Create your first bucket', icon: 'plus', onClick: onCreate }}
      cliCommand="aws --endpoint-url http://localhost:4566 s3 mb s3://my-bucket"
    />
  );
}

// ── Create bucket dialog ─────────────────────────────────────────────────────
const __CREATE_CSS = `
  .fci-create { padding: 18px 20px 16px; }
  .fci-create h2 { font: 600 16px/1.2 "Geist"; letter-spacing:-.01em; margin: 0 0 4px; color: var(--text); }
  .fci-create p  { font: 12.5px/1.4 "Geist"; color: var(--text-muted); margin: 0 0 16px; }
  .fci-create label { display:block; font:500 12.5px/1 "Geist"; color: var(--text-1); margin: 10px 0 6px; }
  .fci-create .helper { font:11.5px/1.3 "Geist"; color: var(--text-muted); margin-top: 6px; }
  .fci-create input { width:100%; height:34px; padding: 0 12px; border-radius:7px; border:1px solid var(--border);
    background: var(--surface); color: var(--text); font: 500 13px/1 "JetBrains Mono", ui-monospace, monospace; outline:none; }
  .fci-create input:focus { border-color: var(--accent); }
  .fci-create select { width:100%; height:34px; padding: 0 10px; border-radius:7px; border:1px solid var(--border);
    background: var(--surface); color: var(--text); font: 500 13px/1 "Geist"; }
  .fci-create-ft { padding: 12px 20px; border-top:1px solid var(--border-soft); display:flex; align-items:center; justify-content:space-between; gap:10px; }
  .fci-create-ft .left { font-size:11.5px; color: var(--text-muted); }
`;
function CreateBucketDialog({ open, onClose }) {
  const [name, setName] = React.useState('');
  const [region, setRegion] = React.useState('us-east-1');
  const valid = /^[a-z0-9][a-z0-9.\-]{1,61}[a-z0-9]$/.test(name);
  const create = () => {
    onClose();
    window.fciToast?.({ tone: 'ok', title: 'Bucket created', body: `${name} is ready at ${region}` });
    setName('');
  };
  return (
    <Dialog open={open} onClose={onClose} maxWidth={460}>
      <style>{__CREATE_CSS}</style>
      <div className="fci-create">
        <h2>Create bucket</h2>
        <p>Buckets live in your local Floci. Anything goes — no global namespace collision.</p>
        <label>Bucket name</label>
        <input autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="my-new-bucket" />
        <div className="helper">Lowercase, numbers, dots, dashes — between 3 and 63 chars.</div>

        <label>Region</label>
        <select value={region} onChange={(e) => setRegion(e.target.value)}>
          {['us-east-1', 'us-east-2', 'us-west-1', 'us-west-2', 'eu-west-1', 'eu-central-1', 'ap-southeast-1', 'ap-northeast-1'].map((r) => <option key={r}>{r}</option>)}
        </select>
      </div>
      <div className="fci-create-ft">
        <span className="left">Floci accepts any region; pick the one your code expects.</span>
        <div style={{display:'flex', gap:8}}>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button variant="primary" disabled={!valid} onClick={create}>Create bucket</Button>
        </div>
      </div>
    </Dialog>
  );
}

// Expose CSS constants for cross-file pages (Babel script files don't share scope).
Object.assign(window, { Dashboard, S3BucketList, EmptyBuckets, Sparkline,
  __PAGE_CSS, __S3_CSS });
