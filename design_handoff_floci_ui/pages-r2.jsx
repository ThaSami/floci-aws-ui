// pages-r2.jsx — Round 2 pages: SQS list, SQS detail, S3 bucket detail.

// ─────────────────────────────────────────────────────────────────────────────
// Shared sample data
// ─────────────────────────────────────────────────────────────────────────────
const SAMPLE_QUEUES = [
  { name: 'order-events.fifo',       type: 'FIFO',     depth: 142,  inflight: 8,  dlq: 'order-events-dlq', created: '2025-08-12', age: '2d 14h' },
  { name: 'order-events-dlq',        type: 'Standard', depth: 3,    inflight: 0,  dlq: null,                created: '2025-08-12', age: '2d 14h', isDlq: true },
  { name: 'email-outbound',          type: 'Standard', depth: 27,   inflight: 4,  dlq: 'email-outbound-dlq',created: '2025-09-04', age: '36h' },
  { name: 'email-outbound-dlq',      type: 'Standard', depth: 0,    inflight: 0,  dlq: null,                created: '2025-09-04', age: '36h', isDlq: true },
  { name: 'webhook-retries.fifo',    type: 'FIFO',     depth: 14,   inflight: 2,  dlq: null,                created: '2025-10-21', age: '4h' },
  { name: 'image-transcode',         type: 'Standard', depth: 0,    inflight: 0,  dlq: null,                created: '2025-10-30', age: '52m' },
  { name: 'analytics-stream-ingest', type: 'Standard', depth: 4318, inflight: 64, dlq: 'analytics-dlq',     created: '2025-07-09', age: '5d 2h' },
];

// Sample objects for S3 bucket detail (floci-images-dev)
const SAMPLE_OBJECTS_BY_BUCKET = {
  'floci-images-dev': {
    '': [
      { type: 'folder', name: 'avatars/' },
      { type: 'folder', name: 'screenshots/' },
      { type: 'folder', name: 'thumbnails/' },
      { type: 'image',  name: 'logo.png',         size: 14_823,     modified: '2025-10-30T16:21:00Z', storage: 'STANDARD' },
      { type: 'image',  name: 'hero-banner.jpg',  size: 482_113,    modified: '2025-10-28T10:04:00Z', storage: 'STANDARD' },
      { type: 'json',   name: 'manifest.json',    size: 2_104,      modified: '2025-10-30T18:11:00Z', storage: 'STANDARD' },
      { type: 'text',   name: 'README.txt',       size: 612,        modified: '2025-10-21T09:00:00Z', storage: 'STANDARD' },
    ],
    'avatars/': [
      { type: 'image', name: 'alex.png',     size: 18_204, modified: '2025-10-22T11:20:00Z', storage: 'STANDARD' },
      { type: 'image', name: 'jamie.jpg',    size: 22_481, modified: '2025-10-22T11:21:00Z', storage: 'STANDARD' },
      { type: 'image', name: 'mira.png',     size: 19_402, modified: '2025-10-22T11:22:00Z', storage: 'STANDARD' },
      { type: 'image', name: 'sam-2.webp',   size: 12_104, modified: '2025-10-22T11:23:00Z', storage: 'STANDARD_IA' },
    ],
    'screenshots/': [
      { type: 'image', name: 'console-light.png',  size: 612_402,   modified: '2025-10-29T15:08:00Z', storage: 'STANDARD' },
      { type: 'image', name: 'console-dark.png',   size: 598_812,   modified: '2025-10-29T15:08:00Z', storage: 'STANDARD' },
      { type: 'image', name: 'palette-open.png',   size: 824_010,   modified: '2025-10-30T11:42:00Z', storage: 'STANDARD' },
      { type: 'video', name: 'demo-1080p.mp4',     size: 24_618_413,modified: '2025-10-30T11:55:00Z', storage: 'STANDARD' },
    ],
    'thumbnails/': [
      { type: 'image', name: 'thumb-001.png', size: 4_212, modified: '2025-10-31T08:00:00Z', storage: 'ONEZONE_IA' },
      { type: 'image', name: 'thumb-002.png', size: 4_412, modified: '2025-10-31T08:00:00Z', storage: 'ONEZONE_IA' },
      { type: 'image', name: 'thumb-003.png', size: 4_018, modified: '2025-10-31T08:00:00Z', storage: 'ONEZONE_IA' },
      { type: 'image', name: 'thumb-004.png', size: 4_812, modified: '2025-10-31T08:00:00Z', storage: 'ONEZONE_IA' },
      { type: 'image', name: 'thumb-005.png', size: 4_118, modified: '2025-10-31T08:00:00Z', storage: 'ONEZONE_IA' },
    ],
  },
};
// Generic fallback for buckets we don't have data for — generate a small list.
function getObjects(bucket, prefix) {
  const tree = SAMPLE_OBJECTS_BY_BUCKET[bucket];
  if (tree) return tree[prefix || ''] || [];
  // Fallback: empty-ish
  if (!prefix) {
    return [
      { type: 'folder', name: 'logs/' },
      { type: 'json',   name: 'config.json', size: 1024, modified: '2025-10-28T10:00:00Z', storage: 'STANDARD' },
      { type: 'text',   name: 'manifest.txt', size: 412, modified: '2025-10-28T10:00:00Z', storage: 'STANDARD' },
    ];
  }
  return [];
}

function fmtBytes(b) {
  if (b == null) return '—';
  if (b < 1024) return b + ' B';
  if (b < 1024*1024) return (b/1024).toFixed(1) + ' KB';
  if (b < 1024*1024*1024) return (b/1024/1024).toFixed(1) + ' MB';
  return (b/1024/1024/1024).toFixed(2) + ' GB';
}
function fmtRel(iso) {
  const d = new Date(iso); const now = new Date();
  const diff = (now - d) / 1000;
  if (diff < 60) return Math.floor(diff) + 's ago';
  if (diff < 3600) return Math.floor(diff/60) + 'm ago';
  if (diff < 86400) return Math.floor(diff/3600) + 'h ago';
  if (diff < 86400*7) return Math.floor(diff/86400) + 'd ago';
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}
function iconForObject(type) {
  return { folder: 'folder', image: 'fileImage', json: 'fileJson', text: 'fileText',
           code: 'fileCode', video: 'fileVideo', zip: 'fileZip' }[type] || 'file';
}

// ─────────────────────────────────────────────────────────────────────────────
// SQS Queue List
// ─────────────────────────────────────────────────────────────────────────────
const __SQS_LIST_CSS = `
  .fci-q-row .name { display:flex; align-items:center; gap:9px; }
  .fci-q-row .name .ico { color: var(--accent); display:inline-flex; }
  .fci-q-row .name a { color: var(--text); font-weight: 500; }
  .fci-q-row .name a:hover { color: var(--accent-text); }
  .fci-q-row .dlq-link { color: var(--text-muted); font-size: 12px; display:inline-flex; align-items:center; gap:5px;
    padding: 1px 6px; border-radius: 4px; transition: background .12s, color .12s; }
  .fci-q-row .dlq-link:hover { background: var(--surface-3); color: var(--text-1); }
  .fci-q-row .depth { display:inline-flex; align-items:baseline; gap:6px; font-variant-numeric: tabular-nums; }
  .fci-q-row .depth .ticker { position:relative; }
  .fci-q-row .depth .ticker::after { content:''; position:absolute; inset:-3px -5px; border-radius: 4px;
    background: color-mix(in oklab, var(--ok) 30%, transparent); opacity:0;
    animation: fci-tick 1.8s cubic-bezier(.2,.7,.2,1); }
  .fci-q-row .depth.pulsing .ticker::after { animation: fci-tick 1.8s cubic-bezier(.2,.7,.2,1); }
  @keyframes fci-tick { 0% { opacity:.5; } 100% { opacity:0; } }
  .fci-q-row .depth .arrow { font-size: 10.5px; opacity:.7; }
  .fci-q-row .depth.up .arrow { color: var(--warn); }
  .fci-q-row .depth.down .arrow { color: var(--ok); }
  .fci-q-row .inflight { font-variant-numeric: tabular-nums; color: var(--text-muted); }
  .fci-q-row .inflight b { color: var(--text); font-weight:500; }
  .fci-q-row .type-pill { font: 500 11px/1 "JetBrains Mono"; color: var(--text-1); padding: 2px 6px;
    border-radius: 4px; background: var(--surface-3); border:1px solid var(--border-soft); }
  .fci-q-row .type-pill[data-t="FIFO"] { color: var(--accent-text); background: var(--accent-soft); border-color: var(--accent-soft-border); }
  .fci-q-row .dlq-self { display:inline-flex; align-items:center; gap:5px; font-size: 11px; color: var(--warn);
    background: var(--warn-soft); border:1px solid color-mix(in oklab, var(--warn) 30%, var(--border)); padding: 1px 6px; border-radius: 4px; }
`;

function SqsQueueList({ onNavigate, openSdk }) {
  const [search, setSearch] = React.useState('');
  // simulated live depth — small jitter every 5s
  const [depthMap, setDepthMap] = React.useState(() => Object.fromEntries(SAMPLE_QUEUES.map((q) => [q.name, { depth: q.depth, inflight: q.inflight, dir: 'flat', pulse: 0 }])));
  React.useEffect(() => {
    const t = setInterval(() => {
      setDepthMap((m) => {
        const next = { ...m };
        SAMPLE_QUEUES.forEach((q) => {
          const prev = next[q.name];
          // bigger queues jitter more
          const jitterAmp = Math.max(1, Math.floor(prev.depth * 0.04));
          const delta = q.depth > 0
            ? Math.round((Math.random() - 0.45) * jitterAmp * 2)
            : 0;
          const newDepth = Math.max(0, prev.depth + delta);
          const newInflight = q.inflight > 0
            ? Math.max(0, prev.inflight + Math.round((Math.random() - 0.5) * 2))
            : 0;
          next[q.name] = {
            depth: newDepth,
            inflight: newInflight,
            dir: delta > 0 ? 'up' : delta < 0 ? 'down' : 'flat',
            pulse: prev.pulse + 1,
          };
        });
        return next;
      });
    }, 5000);
    return () => clearInterval(t);
  }, []);

  const filtered = SAMPLE_QUEUES.filter((q) => !search || q.name.toLowerCase().includes(search.toLowerCase()));

  return (
    <>
      <style>{window.__PAGE_CSS}</style>
      <style>{window.__S3_CSS}</style>
      <style>{__SQS_LIST_CSS}</style>
      <div className="fci-pg fci-page">
        <div className="fci-pg-hd">
          <div>
            <h1 style={{display:'flex', alignItems:'center', gap:10}}>
              <Icon name="queue" size={20} style={{color:'var(--accent)'}} />
              SQS
              <Badge tone="ok" size="sm" dot="ok">Active</Badge>
            </h1>
            <p>Message queues — Standard for throughput, FIFO for order. Depths refresh every 5 s.</p>
          </div>
          <div className="actions">
            <Button variant="ghost" icon="refresh" aria-label="Refresh" />
            <Button variant="ghost" icon="terminal" onClick={() => openSdk({ kind: 'sqs-queue', queue: filtered[0]?.name || 'my-queue' })}>SDK snippet</Button>
            <Button variant="primary" icon="plus">Create queue</Button>
          </div>
        </div>

        <div className="fci-toolbar">
          <div className="search">
            <Icon name="search" size={13} style={{color:'var(--text-muted)'}} />
            <input placeholder="Filter queues by name…" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <Button variant="ghost" icon="filter">Type: All</Button>
          <div className="grow" />
          <span style={{display:'inline-flex', alignItems:'center', gap:6, fontSize:11.5, color:'var(--text-muted)'}}>
            <StatusDot status="ok" size={5} pulse /> Auto-refresh · 5 s
          </span>
        </div>

        <div className="fci-table-wrap">
          <table className="fci-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Type</th>
                <th className="right">Approx. depth</th>
                <th className="right">In flight</th>
                <th>DLQ</th>
                <th className="right">Created</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {filtered.map((q) => {
                const live = depthMap[q.name];
                return (
                  <tr key={q.name} className="fci-q-row">
                    <td>
                      <div className="name">
                        <span className="ico"><Icon name="queue" size={14} /></span>
                        <a href="#" onClick={(e) => { e.preventDefault(); onNavigate({ page: 'service', service: 'sqs', queue: q.name }); }}>{q.name}</a>
                        {q.isDlq && <span className="dlq-self"><Icon name="alert" size={10} stroke={2.2} />DLQ</span>}
                      </div>
                    </td>
                    <td><span className="type-pill" data-t={q.type}>{q.type}</span></td>
                    <td className="right">
                      <span key={live.pulse} className={"depth pulsing " + live.dir}>
                        <span className="ticker">{live.depth.toLocaleString()}</span>
                        {live.dir === 'up'   && <span className="arrow">▲</span>}
                        {live.dir === 'down' && <span className="arrow">▼</span>}
                      </span>
                    </td>
                    <td className="right inflight"><b>{live.inflight}</b></td>
                    <td>
                      {q.dlq ? (
                        <a className="dlq-link" href="#" onClick={(e) => { e.preventDefault(); onNavigate({ page: 'service', service: 'sqs', queue: q.dlq }); }}>
                          <Icon name="arrowright" size={10} stroke={2} /> {q.dlq}
                        </a>
                      ) : <span style={{color:'var(--text-faint)'}}>—</span>}
                    </td>
                    <td className="right muted">{q.age}</td>
                    <td className="right">
                      <span className="row-actions">
                        <Tooltip content="SDK snippet"><Button variant="ghost" size="icon-sm" onClick={() => openSdk({ kind: 'sqs-queue', queue: q.name })}><Icon name="terminal" size={13} /></Button></Tooltip>
                        <Tooltip content="Purge"><Button variant="ghost" size="icon-sm"><Icon name="trash" size={13} /></Button></Tooltip>
                        <Tooltip content="More"><Button variant="ghost" size="icon-sm"><Icon name="more" size={13} /></Button></Tooltip>
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <div className="fci-table-ft">
            <span><span className="tabular">{filtered.length}</span> queues · {filtered.reduce((a, q) => a + (depthMap[q.name]?.depth ?? 0), 0).toLocaleString()} pending · {filtered.reduce((a, q) => a + (depthMap[q.name]?.inflight ?? 0), 0)} in flight</span>
            <span style={{display:'flex', alignItems:'center', gap:6}}>
              <kbd>↑</kbd><kbd>↓</kbd> navigate &nbsp; <kbd>↵</kbd> open
            </span>
          </div>
        </div>
      </div>
    </>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// SQS Queue Detail — split send/receive
// ─────────────────────────────────────────────────────────────────────────────
const __SQS_DETAIL_CSS = `
  .fci-q-detail { display:grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.05fr); gap: 16px; margin-top: 12px; }
  @media (max-width: 1100px) { .fci-q-detail { grid-template-columns: 1fr; } }

  .fci-q-panel { background: var(--surface); border:1px solid var(--border-soft); border-radius: var(--radius-lg);
    box-shadow: var(--shadow-1); display:flex; flex-direction:column; min-width:0; }
  .fci-q-panel-h { display:flex; align-items:center; gap:10px; padding: 12px 14px; border-bottom: 1px solid var(--border-soft); }
  .fci-q-panel-h h3 { font: 600 13px/1 "Geist"; margin: 0; color: var(--text); }
  .fci-q-panel-h .meta { font-size: 11.5px; color: var(--text-muted); }
  .fci-q-panel-b { padding: 14px; flex: 1; min-width:0; }

  .fci-form-row { display:flex; flex-direction:column; gap: 5px; margin-bottom: 12px; }
  .fci-form-row label { font: 500 12px/1 "Geist"; color: var(--text-1); }
  .fci-form-row .hint { font: 11.5px/1.4 "Geist"; color: var(--text-muted); }
  .fci-form-row .helper { font: 11.5px/1.4 "Geist"; color: var(--text-faint); display:flex; align-items:center; justify-content:space-between; }
  .fci-input  { width:100%; height: 32px; padding: 0 10px; border-radius: 7px; border:1px solid var(--border);
    background: var(--surface-2); color: var(--text); font: 500 12.5px/1 "JetBrains Mono", monospace; outline:none; }
  .fci-input:focus { border-color: var(--accent); background: var(--elevated); }
  .fci-textarea { width:100%; min-height: 168px; padding: 10px; border-radius: 8px; border:1px solid var(--border);
    background: var(--surface-2); color: var(--text-1); font: 500 12.5px/1.55 "JetBrains Mono", monospace; outline:none; resize: vertical; }
  .fci-textarea:focus { border-color: var(--accent); background: var(--elevated); }

  .fci-attrs { display:flex; flex-direction:column; gap: 6px; }
  .fci-attr-row { display:grid; grid-template-columns: 140px 80px 1fr 28px; gap: 6px; align-items:center; }
  .fci-attr-row input { height: 28px; padding: 0 8px; border:1px solid var(--border-soft); border-radius: 6px;
    background: var(--surface-2); color: var(--text); font: 500 12px/1 "JetBrains Mono", monospace; outline:none; }
  .fci-attr-row input:focus { border-color: var(--accent); background: var(--elevated); }
  .fci-attr-row select { height: 28px; padding: 0 6px; border:1px solid var(--border-soft); border-radius: 6px;
    background: var(--surface-2); color: var(--text-1); font: 500 11px/1 "JetBrains Mono"; }

  .fci-msg-card { padding: 10px 12px; border:1px solid var(--border-soft); border-radius: 8px;
    background: var(--surface-2); margin-bottom: 8px; transition: border-color .12s; }
  .fci-msg-card:hover { border-color: var(--border); }
  .fci-msg-h { display:flex; align-items:center; gap:8px; font-size: 11.5px; color: var(--text-muted); margin-bottom: 6px; }
  .fci-msg-h .mid { font: 500 11px/1 "JetBrains Mono"; color: var(--text-1); }
  .fci-msg-h .age { margin-left:auto; font-variant-numeric: tabular-nums; }
  .fci-msg-body { font: 12px/1.45 "JetBrains Mono"; color: var(--text-1); background: var(--bg-sunken);
    border:1px solid var(--border-soft); border-radius: 6px; padding: 8px 10px; overflow-x:auto; white-space:pre; }
  .fci-msg-attrs { display:flex; gap: 4px; flex-wrap: wrap; margin-top: 6px; }
  .fci-msg-attr { font: 500 10.5px/1 "JetBrains Mono"; color: var(--text-muted); padding: 2px 5px; border-radius: 3px;
    background: var(--surface-3); }
  .fci-msg-attr b { color: var(--text); font-weight: 600; }

  /* visibility window indicator */
  .fci-vw { display:flex; align-items:center; gap:8px; margin-top: 8px; }
  .fci-vw .bar { flex:1; height: 4px; border-radius: 99px; background: var(--surface-3); overflow:hidden; position:relative; }
  .fci-vw .bar i { position:absolute; left:0; top:0; bottom:0; background: linear-gradient(to right, var(--ok), color-mix(in oklab, var(--ok) 60%, var(--warn))); border-radius:99px; }
  .fci-vw .label { font: 11px/1 "Geist"; color: var(--text-muted); font-variant-numeric: tabular-nums; min-width: 86px; text-align:right; display:flex; align-items:center; gap:4px; justify-content:flex-end; }

  /* Meta strip */
  .fci-q-meta-strip { display:flex; align-items:center; gap: 18px; padding: 10px 16px; background: var(--surface);
    border:1px solid var(--border-soft); border-radius: var(--radius-lg); margin-top: 4px;
    flex-wrap: wrap; }
  .fci-q-meta-strip .item { display:flex; flex-direction: column; gap:2px; }
  .fci-q-meta-strip .k { font: 10.5px/1 "Geist"; color: var(--text-muted); letter-spacing:.06em; text-transform:uppercase; }
  .fci-q-meta-strip .v { font: 500 13px/1 "Geist"; color: var(--text); font-variant-numeric: tabular-nums; display:flex; align-items:center; gap:6px; }
  .fci-q-meta-strip .item.depth .v { font-weight:600; }
  .fci-q-meta-strip .grow { flex:1; }
`;

const SAMPLE_MESSAGES = [
  {
    id: '8a3f1c-...-2e98', group: 'order-1042', dedupe: 'dd-7c4f',
    sent: '32s ago', visible: 28, vwTotal: 30,
    body: '{\n  "event": "order.placed",\n  "id": "ord_1042",\n  "amount": 8400,\n  "currency": "USD",\n  "customer": "cus_7f3a"\n}',
    attrs: [{ k: 'event', v: 'order.placed' }, { k: 'priority', v: 'normal' }],
  },
  {
    id: '4e9b22-...-aa01', group: 'order-1041', dedupe: 'dd-9a12',
    sent: '1m ago', visible: 14, vwTotal: 30,
    body: '{\n  "event": "order.placed",\n  "id": "ord_1041",\n  "amount": 12700\n}',
    attrs: [{ k: 'event', v: 'order.placed' }],
  },
  {
    id: 'f0c2bb-...-1a44', group: 'order-1040', dedupe: 'dd-3b88',
    sent: '2m ago', visible: 4, vwTotal: 30,
    body: '{\n  "event": "order.canceled",\n  "id": "ord_1040",\n  "reason": "user_cancel"\n}',
    attrs: [{ k: 'event', v: 'order.canceled' }, { k: 'priority', v: 'high' }],
  },
];

function SqsQueueDetail({ queue, onNavigate, openSdk }) {
  const q = SAMPLE_QUEUES.find((x) => x.name === queue) || SAMPLE_QUEUES[0];
  const isFifo = q.type === 'FIFO';
  const [body, setBody] = React.useState('{\n  "event": "order.placed",\n  "id": "ord_1043"\n}');
  const [groupId, setGroupId] = React.useState('order-1043');
  const [dedupe, setDedupe] = React.useState('');
  const [attrs, setAttrs] = React.useState([{ k: 'event', v: 'order.placed', type: 'String' }]);
  const [messages, setMessages] = React.useState(SAMPLE_MESSAGES);
  const [polling, setPolling] = React.useState(true);
  // tick visibility down each second
  React.useEffect(() => {
    const t = setInterval(() => {
      setMessages((ms) => ms.map((m) => ({ ...m, visible: Math.max(0, m.visible - 1) })));
    }, 1000);
    return () => clearInterval(t);
  }, []);

  const send = () => {
    const id = (Math.random().toString(36).slice(2, 8) + '-...-' + Math.random().toString(36).slice(2, 6));
    setMessages((ms) => [{
      id, group: isFifo ? groupId : null, dedupe: isFifo ? (dedupe || 'auto-' + Math.random().toString(36).slice(2,7)) : null,
      sent: 'just now', visible: 30, vwTotal: 30,
      body, attrs: attrs.filter((a) => a.k).map((a) => ({ k: a.k, v: a.v })),
    }, ...ms]);
    window.fciToast?.({ tone: 'ok', title: 'Message sent', body: `1 message added to ${q.name}` });
  };

  const purge = () => {
    if (!confirm(`Purge all messages in ${q.name}? This cannot be undone.`)) return;
    setMessages([]);
    window.fciToast?.({ tone: 'ok', title: 'Queue purged', body: `${q.name} is now empty` });
  };
  const redrive = () => {
    window.fciToast?.({ tone: 'ok', title: 'Redrive started', body: `Moving messages to ${q.name}` });
  };

  return (
    <>
      <style>{window.__PAGE_CSS}</style>
      <style>{window.__S3_CSS}</style>
      <style>{__SQS_DETAIL_CSS}</style>
      <div className="fci-pg fci-page" style={{paddingTop:18}}>
        <div className="fci-pg-hd" style={{paddingBottom: 12}}>
          <div>
            <h1 style={{display:'flex', alignItems:'center', gap:10}}>
              <Icon name="queue" size={20} style={{color:'var(--accent)'}} />
              <span className="mono" style={{fontSize:18, fontWeight:600}}>{q.name}</span>
              <Badge tone={isFifo ? 'accent' : 'ghost'} size="sm">{q.type}</Badge>
              {q.isDlq && <Badge tone="warn" size="sm" dot="warn">DLQ</Badge>}
            </h1>
            <p style={{margin:'6px 0 0', fontSize:13}}>{q.isDlq ? 'Dead-letter queue. Messages here failed processing — inspect or redrive.' : 'Inspect, send and peek messages without leaving the laptop.'}</p>
          </div>
          <div className="actions">
            {q.isDlq && <Button variant="default" icon="redrive" onClick={redrive}>Redrive messages</Button>}
            <Button variant="ghost" icon="terminal" onClick={() => openSdk({ kind: 'sqs-queue', queue: q.name })}>SDK snippet</Button>
            <Button variant="ghost" icon="trash" onClick={purge}>Purge</Button>
          </div>
        </div>

        {/* Meta strip */}
        <div className="fci-q-meta-strip">
          <div className="item depth"><span className="k">Approx. depth</span><span className="v"><StatusDot status="ok" size={5} pulse />{messages.length.toLocaleString()}</span></div>
          <div className="item"><span className="k">In flight</span><span className="v">{messages.filter((m) => m.visible < m.vwTotal && m.visible > 0).length}</span></div>
          <div className="item"><span className="k">Visibility timeout</span><span className="v">30 s</span></div>
          <div className="item"><span className="k">Retention</span><span className="v">4 days</span></div>
          <div className="item"><span className="k">URL</span><span className="v mono" style={{fontSize:11.5}}>http://localhost:4566/000000000000/{q.name}</span></div>
          <div className="grow" />
          <div className="item"><span className="k">Auto-poll</span><span className="v">
            <button onClick={() => setPolling(!polling)} style={{display:'inline-flex',alignItems:'center',gap:6,padding:'3px 8px',borderRadius:6,background:'var(--surface-3)',border:'1px solid var(--border-soft)',color:'var(--text)',font:'500 12px/1 Geist',cursor:'default'}}>
              <Icon name={polling ? 'pause' : 'play'} size={11}/>
              {polling ? 'On' : 'Off'}
            </button>
          </span></div>
        </div>

        <div className="fci-q-detail">
          {/* LEFT — Send */}
          <div className="fci-q-panel">
            <div className="fci-q-panel-h">
              <Icon name="send" size={14} style={{color:'var(--accent)'}} />
              <h3>Send message</h3>
              <span className="meta" style={{marginLeft:'auto'}}>{isFifo ? 'Group ID required · dedupe optional' : 'Standard delivery'}</span>
            </div>
            <div className="fci-q-panel-b">
              <div className="fci-form-row">
                <label>Body</label>
                <textarea className="fci-textarea" value={body} onChange={(e) => setBody(e.target.value)} spellCheck="false" />
                <div className="helper">
                  <span>{body.length} chars · {new Blob([body]).size} B</span>
                  <span>JSON detected — Floci validates before send</span>
                </div>
              </div>

              {isFifo && (
                <>
                  <div className="fci-form-row">
                    <label>Message group ID</label>
                    <input className="fci-input" value={groupId} onChange={(e) => setGroupId(e.target.value)} placeholder="order-1234" />
                  </div>
                  <div className="fci-form-row">
                    <label>Deduplication ID <span style={{color:'var(--text-faint)', fontWeight:400}}>(optional)</span></label>
                    <input className="fci-input" value={dedupe} onChange={(e) => setDedupe(e.target.value)} placeholder="auto" />
                  </div>
                </>
              )}

              <div className="fci-form-row">
                <label>Attributes</label>
                <div className="fci-attrs">
                  {attrs.map((a, i) => (
                    <div key={i} className="fci-attr-row">
                      <input placeholder="key" value={a.k} onChange={(e) => setAttrs((xs) => xs.map((x, j) => j === i ? { ...x, k: e.target.value } : x))} />
                      <select value={a.type} onChange={(e) => setAttrs((xs) => xs.map((x, j) => j === i ? { ...x, type: e.target.value } : x))}>
                        <option>String</option><option>Number</option><option>Binary</option>
                      </select>
                      <input placeholder="value" value={a.v} onChange={(e) => setAttrs((xs) => xs.map((x, j) => j === i ? { ...x, v: e.target.value } : x))} />
                      <Button variant="ghost" size="icon-sm" onClick={() => setAttrs((xs) => xs.filter((_, j) => j !== i))}><Icon name="x" size={12}/></Button>
                    </div>
                  ))}
                  <Button variant="ghost" size="sm" icon="plus" onClick={() => setAttrs((xs) => [...xs, { k: '', v: '', type: 'String' }])}>Add attribute</Button>
                </div>
              </div>

              <div style={{display:'flex', gap:8, justifyContent:'flex-end', marginTop: 4}}>
                <Button variant="ghost" onClick={() => setBody('')}>Clear</Button>
                <Button variant="primary" icon="send" onClick={send}>Send message</Button>
              </div>
            </div>
          </div>

          {/* RIGHT — Receive / peek */}
          <div className="fci-q-panel">
            <div className="fci-q-panel-h">
              <Icon name="eye" size={14} style={{color:'var(--accent)'}} />
              <h3>Receive · Peek</h3>
              <span className="meta" style={{marginLeft:'auto', display:'inline-flex', alignItems:'center', gap:6}}>
                <StatusDot status="ok" size={5} pulse /> Long poll · 20 s
              </span>
            </div>
            <div className="fci-q-panel-b" style={{paddingTop: 12}}>
              {messages.length === 0 ? (
                <div style={{padding:'40px 16px', textAlign:'center', color:'var(--text-muted)', border:'1px dashed var(--border-strong)', borderRadius:10}}>
                  <Icon name="inbox" size={22} style={{margin:'0 auto 8px', color:'var(--text-faint)'}} />
                  <div style={{font:'500 13px Geist', color:'var(--text-1)'}}>Queue empty</div>
                  <div style={{fontSize:12, marginTop:4}}>Send a message from the left, or peek will continue polling.</div>
                </div>
              ) : (
                messages.slice(0, 6).map((m) => (
                  <div key={m.id} className="fci-msg-card">
                    <div className="fci-msg-h">
                      <Icon name="msgSquare" size={13} style={{color:'var(--text-muted)'}}/>
                      <span className="mid">{m.id}</span>
                      {m.group && <span style={{padding:'1px 5px', background:'var(--surface-3)', borderRadius:3}}>group:{m.group}</span>}
                      <span className="age">{m.sent}</span>
                    </div>
                    <div className="fci-msg-body">{m.body}</div>
                    {m.attrs && m.attrs.length > 0 && (
                      <div className="fci-msg-attrs">
                        {m.attrs.map((a, j) => (
                          <span key={j} className="fci-msg-attr"><b>{a.k}</b>:{a.v}</span>
                        ))}
                      </div>
                    )}
                    <div className="fci-vw">
                      <div className="bar"><i style={{width: `${Math.max(0, (m.visible / m.vwTotal) * 100)}%`}} /></div>
                      <span className="label"><Icon name="hourglass" size={10}/> visible in <b style={{color:'var(--text)', fontWeight:600}}>{m.visible}s</b></span>
                    </div>
                  </div>
                ))
              )}
              {messages.length > 6 && (
                <div style={{padding:'8px 4px', fontSize:12, color:'var(--text-muted)', textAlign:'center'}}>
                  +{messages.length - 6} more messages — receive to dequeue
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

Object.assign(window, { SqsQueueList, SqsQueueDetail, SAMPLE_QUEUES, getObjects, fmtBytes, fmtRel, iconForObject });
