// pages-r2-s3.jsx — S3 bucket detail / object browser, slide-out object panel,
// presigned URL dialog, drag-and-drop upload zone, error-as-explainer.

const __S3_DETAIL_CSS = `
  /* Header strip with bucket facts */
  .fci-bd-strip { display:flex; align-items:center; gap: 18px; padding: 10px 16px; background: var(--surface);
    border:1px solid var(--border-soft); border-radius: var(--radius-lg); flex-wrap: wrap; }
  .fci-bd-strip .item { display:flex; flex-direction: column; gap:2px; }
  .fci-bd-strip .k { font: 10.5px/1 "Geist"; color: var(--text-muted); letter-spacing:.06em; text-transform:uppercase; }
  .fci-bd-strip .v { font: 500 13px/1 "Geist"; color: var(--text); font-variant-numeric: tabular-nums; display:flex; align-items:center; gap:6px; }
  .fci-bd-strip .grow { flex:1; }

  /* Path navigator */
  .fci-bd-path { display:flex; align-items:center; gap: 4px; margin: 16px 0 8px; padding: 6px 8px; background: var(--bg-sunken);
    border:1px solid var(--border-soft); border-radius: 8px; font: 500 12px/1 "JetBrains Mono"; flex-wrap: wrap; }
  .fci-bd-path .seg { padding: 4px 7px; border-radius: 5px; color: var(--text-1); cursor:default; transition: background .12s, color .12s; }
  .fci-bd-path .seg:hover { background: var(--surface-3); }
  .fci-bd-path .seg[data-cur="1"] { color: var(--accent-text); font-weight: 600; }
  .fci-bd-path .sep { color: var(--text-faint); font-size: 11px; }

  /* Drag-drop overlay */
  .fci-dd-zone { position:relative; }
  .fci-dd-overlay { position:absolute; inset:-4px; border-radius: 14px;
    background: color-mix(in oklab, var(--accent) 8%, transparent);
    border: 2px dashed var(--accent); display:flex; align-items:center; justify-content:center;
    pointer-events:none; opacity:0; transition: opacity .15s; z-index:50; }
  .fci-dd-zone[data-drag="1"] .fci-dd-overlay { opacity: 1; }
  .fci-dd-overlay .pill { background: var(--elevated); border:1px solid var(--accent-soft-border); padding: 14px 22px; border-radius: 12px;
    box-shadow: var(--shadow-pop); display:flex; align-items:center; gap:10px; }
  .fci-dd-overlay .pill .ico { width:32px; height:32px; border-radius: 8px; background: var(--accent-soft); color: var(--accent-text);
    display:flex; align-items:center; justify-content:center; }
  .fci-dd-overlay .pill .title { font: 600 14px/1.2 "Geist"; color: var(--text); }
  .fci-dd-overlay .pill .sub   { font: 12px/1.4 "Geist"; color: var(--text-muted); margin-top: 2px; }

  /* Inline upload bar — top of table when uploading */
  .fci-upload-bar { display:flex; align-items:center; gap: 10px; padding: 8px 12px; background: var(--accent-soft);
    border: 1px solid var(--accent-soft-border); border-radius: 8px; margin: 0 0 10px; }
  .fci-upload-bar .progress { flex:1; height: 4px; border-radius:99px; background: color-mix(in oklab, var(--accent) 18%, transparent); overflow:hidden; }
  .fci-upload-bar .progress i { display:block; height: 100%; background: var(--accent); transition: width .25s linear; }
  .fci-upload-bar .label { font: 500 12px/1 "Geist"; color: var(--accent-text); }

  /* Object rows */
  .fci-obj-name { display:flex; align-items:center; gap:9px; min-width: 0; }
  .fci-obj-name .ico { color: var(--text-muted); display:inline-flex; flex-shrink:0; }
  .fci-obj-name .ico.folder { color: var(--accent); }
  .fci-obj-name .ico.image  { color: oklch(0.68 0.12 230); }
  .fci-obj-name .ico.json   { color: oklch(0.66 0.13 75); }
  .fci-obj-name .ico.video  { color: oklch(0.66 0.13 290); }
  .fci-obj-name .ico.text   { color: var(--text-1); }
  [data-theme="dark"] .fci-obj-name .ico.image { color: oklch(0.78 0.12 230); }
  [data-theme="dark"] .fci-obj-name .ico.json  { color: oklch(0.82 0.13 75); }
  [data-theme="dark"] .fci-obj-name .ico.video { color: oklch(0.78 0.12 290); }
  .fci-obj-name .label { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; min-width: 0; flex:1; color: var(--text); }
  .fci-obj-name .label.folder { color: var(--accent-text); font-weight: 500; }
  .fci-obj-name a { color: inherit; }
  .fci-obj-name a:hover { color: var(--accent-text); }

  .fci-storage-pill { font: 500 10.5px/1 "JetBrains Mono"; color: var(--text-muted); padding: 2px 6px; border-radius: 4px;
    background: var(--surface-3); white-space: nowrap; display:inline-flex; align-items:center; gap:4px; }
  .fci-storage-pill[data-c="STANDARD"]     { color: var(--text-1); }
  .fci-storage-pill[data-c="STANDARD_IA"]  { color: var(--info); background: var(--info-soft); }
  .fci-storage-pill[data-c="ONEZONE_IA"]   { color: color-mix(in oklab, var(--info) 50%, var(--text)); }
  .fci-storage-pill[data-c="GLACIER"]      { color: oklch(0.5 0.08 220); background: color-mix(in oklab, oklch(0.5 0.08 220) 14%, var(--surface-3)); }
  .fci-storage-pill[data-c="DEEP_ARCHIVE"] { color: oklch(0.42 0.08 220); background: color-mix(in oklab, oklch(0.42 0.08 220) 14%, var(--surface-3)); }
`;

const __OBJ_PANEL_CSS = `
  .fci-op-scrim { position: fixed; inset: 0; background: color-mix(in oklab, oklch(0.1 0.02 260) 22%, transparent);
    backdrop-filter: blur(2px); -webkit-backdrop-filter: blur(2px); z-index: 800; opacity:0; transition: opacity .2s;
    pointer-events: none; }
  .fci-op-scrim[data-open="1"] { opacity: 1; pointer-events: auto; }

  .fci-op { position: fixed; top: 0; right: 0; bottom: 0; width: min(560px, 90vw); background: var(--elevated);
    border-left: 1px solid var(--border); box-shadow: var(--shadow-pop); z-index: 900; display:flex; flex-direction: column;
    transform: translateX(100%); transition: transform .25s cubic-bezier(.2,.7,.2,1); }
  .fci-op[data-open="1"] { transform: translateX(0); }

  .fci-op-hd { display:flex; align-items:flex-start; gap: 12px; padding: 16px 18px 12px; border-bottom: 1px solid var(--border-soft); }
  .fci-op-hd .ico { width:36px; height:36px; border-radius: 9px; flex-shrink:0; display:flex; align-items:center; justify-content:center;
    background: var(--surface-2); border:1px solid var(--border-soft); color: var(--text-1); }
  .fci-op-hd .ico.image  { color: oklch(0.68 0.12 230); background: color-mix(in oklab, oklch(0.68 0.12 230) 12%, var(--surface-2)); }
  .fci-op-hd .ico.json   { color: oklch(0.66 0.13 75); background: color-mix(in oklab, oklch(0.66 0.13 75) 12%, var(--surface-2)); }
  .fci-op-hd .ico.video  { color: oklch(0.66 0.13 290); background: color-mix(in oklab, oklch(0.66 0.13 290) 12%, var(--surface-2)); }
  .fci-op-hd .meta { flex:1; min-width:0; }
  .fci-op-hd .name { font: 500 14px/1.3 "JetBrains Mono"; color: var(--text); word-break: break-all; }
  .fci-op-hd .sub  { font: 12px/1.4 "Geist"; color: var(--text-muted); margin-top: 3px; display:flex; align-items:center; gap:8px; }
  .fci-op-hd .close { margin-left: auto; }

  .fci-op-actions { display:flex; align-items:center; gap: 8px; padding: 0 18px 12px; border-bottom: 1px solid var(--border-soft); }
  .fci-op-actions .grow { flex:1; }

  .fci-op-body { flex:1; overflow-y: auto; padding: 16px 18px 24px; }
  .fci-op-section { margin-bottom: 18px; }
  .fci-op-section h4 { font: 500 11px/1 "Geist"; color: var(--text-muted); letter-spacing: .07em; text-transform: uppercase;
    margin: 0 0 8px; }

  .fci-op-preview { border-radius: 10px; overflow: hidden; border:1px solid var(--border-soft); background: var(--bg-sunken); }
  .fci-op-preview-image { display:flex; align-items:center; justify-content:center; min-height: 200px; padding: 24px;
    background:
      linear-gradient(45deg, color-mix(in oklab, var(--border-soft) 50%, transparent) 25%, transparent 25%),
      linear-gradient(-45deg, color-mix(in oklab, var(--border-soft) 50%, transparent) 25%, transparent 25%),
      linear-gradient(45deg, transparent 75%, color-mix(in oklab, var(--border-soft) 50%, transparent) 75%),
      linear-gradient(-45deg, transparent 75%, color-mix(in oklab, var(--border-soft) 50%, transparent) 75%);
    background-size: 16px 16px;
    background-position: 0 0, 0 8px, 8px -8px, -8px 0px; }
  .fci-op-preview-image .placeholder { background: var(--surface); border: 1px solid var(--border); padding: 16px 24px;
    border-radius: 8px; color: var(--text-muted); font: 500 12px/1.3 "JetBrains Mono"; text-align: center; box-shadow: var(--shadow-1); }
  .fci-op-preview-image .placeholder b { color: var(--text); display:block; margin-bottom: 4px; font-weight: 600; }
  .fci-op-preview-text { padding: 12px 14px; font: 12.5px/1.6 "JetBrains Mono"; color: var(--text-1);
    max-height: 360px; overflow-y: auto; white-space: pre; }

  .fci-op-meta { display:grid; grid-template-columns: 120px 1fr; gap: 6px 14px; font-size: 12px; }
  .fci-op-meta .k { color: var(--text-muted); }
  .fci-op-meta .v { color: var(--text); font: 500 12px/1.4 "JetBrains Mono"; word-break: break-all; }

  /* Presigned URL dialog */
  .fci-presign-body { padding: 18px 20px 4px; }
  .fci-presign-body h2 { font: 600 16px/1.2 "Geist"; margin: 0 0 4px; }
  .fci-presign-body p  { font: 12.5px/1.4 "Geist"; color: var(--text-muted); margin: 0 0 14px; }
  .fci-presign-row { display:flex; gap: 10px; align-items: center; margin-bottom: 12px; }
  .fci-presign-row label { font: 500 12px/1 "Geist"; color: var(--text-1); flex-shrink: 0; min-width: 90px; }
  .fci-presign-row input[type=range] { flex:1; }
  .fci-presign-url { background: var(--bg-sunken); border:1px solid var(--border-soft); border-radius: 8px;
    padding: 10px 12px; font: 12.5px/1.5 "JetBrains Mono"; color: var(--text-1); word-break: break-all; position: relative; max-height: 120px; overflow-y: auto; }
  .fci-presign-url .scheme { color: oklch(0.66 0.13 290); }
  .fci-presign-url .host { color: var(--text); }
  .fci-presign-url .path { color: var(--text-1); }
  .fci-presign-url .q { color: var(--text-muted); }
  [data-theme="dark"] .fci-presign-url .scheme { color: oklch(0.78 0.13 290); }
  .fci-dialog-ft { padding: 12px 20px; border-top:1px solid var(--border-soft);
    display:flex; align-items:center; justify-content:space-between; gap:10px; }
  .fci-dialog-ft .left { font-size:11.5px; color: var(--text-muted); }
`;

// ── helpers ─────────────────────────────────────────────────────────────────
function ObjectIcon({ obj, size = 15 }) {
  const cls = obj.type;
  return <span className={`ico ${cls}`}><Icon name={iconForObject(obj.type)} size={size} /></span>;
}

// ── Slide-out Object Detail panel ───────────────────────────────────────────
function ObjectDetailPanel({ object, bucket, prefix, onClose, openPresign, openSdk }) {
  const isOpen = !!object;
  // close on escape
  React.useEffect(() => {
    if (!isOpen) return;
    const k = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [isOpen, onClose]);

  // sample content for text/json previews
  const sampleText = React.useMemo(() => {
    if (!object) return '';
    if (object.type === 'json') {
      return `{
  "name": "${object.name}",
  "version": "0.18.3",
  "generated_at": "${new Date().toISOString()}",
  "items": [
    { "id": 1, "label": "ord_1041", "amount": 12700 },
    { "id": 2, "label": "ord_1042", "amount":  8400 },
    { "id": 3, "label": "ord_1043", "amount": 24100 }
  ]
}`;
    }
    if (object.type === 'text') {
      return `Floci v0.18.3
─────────────────────────────────────────
A free, open-source local AWS emulator.
Drop in. Develop. Don't get billed.

To run:
  $ docker run -p 4566:4566 floci/floci:latest

Endpoint: http://localhost:4566
Cold start: 24 ms · Image: 40 MB
`;
    }
    return '';
  }, [object]);

  return (
    <>
      <div className="fci-op-scrim" data-open={isOpen ? 1 : 0} onClick={onClose} />
      <aside className="fci-op" data-open={isOpen ? 1 : 0} aria-hidden={!isOpen}>
        {object && (
          <>
            <div className="fci-op-hd">
              <ObjectIcon obj={object} size={18} />
              <div className="meta">
                <div className="name">{object.name}</div>
                <div className="sub">
                  <span className="mono">{fmtBytes(object.size)}</span>
                  <span>·</span>
                  <span>{fmtRel(object.modified)}</span>
                  <span>·</span>
                  <span className="fci-storage-pill" data-c={object.storage}>{object.storage}</span>
                </div>
              </div>
              <Button variant="ghost" size="icon" className="close" onClick={onClose} aria-label="Close">
                <Icon name="x" size={15} />
              </Button>
            </div>

            <div className="fci-op-actions">
              <Button variant="default" icon="download">Download</Button>
              <Button variant="default" icon="presign"
                      onClick={() => openPresign({ bucket, key: (prefix || '') + object.name })}>
                Generate presigned URL
              </Button>
              <Button variant="ghost" icon="copy"
                      onClick={() => { navigator.clipboard?.writeText((prefix || '') + object.name);
                                       window.fciToast?.({ tone: 'ok', title: 'Key copied' }); }}>
                Copy key
              </Button>
              <div className="grow" />
              <Tooltip content="SDK snippet"><Button variant="ghost" size="icon" onClick={() => openSdk({ kind: 's3-bucket', bucket })}><Icon name="terminal" size={15} /></Button></Tooltip>
              <Tooltip content="Delete"><Button variant="ghost" size="icon"><Icon name="trash" size={15} /></Button></Tooltip>
            </div>

            <div className="fci-op-body">
              {/* Preview */}
              <div className="fci-op-section">
                <h4>Preview</h4>
                <div className="fci-op-preview">
                  {object.type === 'image' && (
                    <div className="fci-op-preview-image">
                      <div className="placeholder">
                        <b>{object.name}</b>
                        Inline preview · {fmtBytes(object.size)}
                      </div>
                    </div>
                  )}
                  {(object.type === 'text' || object.type === 'json') && (
                    <pre className="fci-op-preview-text">{sampleText}</pre>
                  )}
                  {object.type === 'video' && (
                    <div className="fci-op-preview-image">
                      <div className="placeholder">
                        <b>▶ {object.name}</b>
                        Video · {fmtBytes(object.size)} · click to play
                      </div>
                    </div>
                  )}
                  {!['image','text','json','video'].includes(object.type) && (
                    <div className="fci-op-preview-image">
                      <div className="placeholder">No inline preview available.</div>
                    </div>
                  )}
                </div>
              </div>

              {/* Metadata */}
              <div className="fci-op-section">
                <h4>Metadata</h4>
                <div className="fci-op-meta">
                  <span className="k">Key</span><span className="v">{(prefix || '') + object.name}</span>
                  <span className="k">Size</span><span className="v">{fmtBytes(object.size)} · {object.size?.toLocaleString()} B</span>
                  <span className="k">Last modified</span><span className="v">{new Date(object.modified).toLocaleString()}</span>
                  <span className="k">Storage class</span><span className="v">{object.storage}</span>
                  <span className="k">ETag</span><span className="v">"3d8a5f29c1e4b6d217a094f8e2c1{(object.name.length).toString(16)}…"</span>
                  <span className="k">Content-Type</span><span className="v">
                    {{ image: 'image/' + (object.name.split('.').pop() || 'png'),
                       json: 'application/json', text: 'text/plain',
                       video: 'video/mp4' }[object.type] || 'binary/octet-stream'}
                  </span>
                  <span className="k">URL (path-style)</span><span className="v">http://localhost:4566/{bucket}/{(prefix || '') + object.name}</span>
                </div>
              </div>

              {/* Object tags */}
              <div className="fci-op-section">
                <h4>Tags</h4>
                <div style={{display:'flex', gap:6, flexWrap:'wrap'}}>
                  <Badge tone="ghost">env=dev</Badge>
                  <Badge tone="ghost">owner=floci</Badge>
                  <Button variant="ghost" size="sm" icon="plus">Add tag</Button>
                </div>
              </div>
            </div>
          </>
        )}
      </aside>
    </>
  );
}

// ── Presigned URL dialog ────────────────────────────────────────────────────
function PresignDialog({ open, target, onClose, endpoint }) {
  const [expires, setExpires] = React.useState(3600);
  const [method, setMethod] = React.useState('GET');
  // build url
  const url = React.useMemo(() => {
    if (!target) return '';
    const sig = 'X-Amz-Signature=' + Math.random().toString(16).slice(2, 26) + Math.random().toString(16).slice(2, 26);
    const cred = 'X-Amz-Credential=floci%2F20251101%2Fus-east-1%2Fs3%2Faws4_request';
    return `${endpoint || 'http://localhost:4566'}/${target.bucket}/${target.key}?X-Amz-Algorithm=AWS4-HMAC-SHA256&${cred}&X-Amz-Date=20251101T120000Z&X-Amz-Expires=${expires}&X-Amz-SignedHeaders=host&${sig}`;
  }, [target, expires, endpoint]);
  const human = expires < 60 ? `${expires}s` : expires < 3600 ? `${Math.round(expires/60)}m` : expires < 86400 ? `${Math.round(expires/3600)}h` : `${Math.round(expires/86400)}d`;
  return (
    <Dialog open={open} onClose={onClose} maxWidth={560}>
      <div className="fci-presign-body">
        <h2>Generate presigned URL</h2>
        <p>Time-limited, signed link. Floci returns one identical to AWS — paste it anywhere.</p>

        <div className="fci-presign-row">
          <label>Method</label>
          <div style={{display:'flex', gap:4, background:'var(--surface-3)', padding:2, borderRadius:7}}>
            {['GET','PUT','DELETE'].map((m) => (
              <button key={m} onClick={() => setMethod(m)}
                style={{appearance:'none', border:0, height:24, padding:'0 10px', borderRadius:5, background: method === m ? 'var(--elevated)' : 'transparent', color: method === m ? 'var(--text)' : 'var(--text-muted)', font:'500 12px/1 Geist', cursor:'default', boxShadow: method === m ? 'var(--shadow-1)' : 'none'}}>{m}</button>
            ))}
          </div>
        </div>
        <div className="fci-presign-row">
          <label>Expires in</label>
          <input type="range" min={60} max={604800} step={60} value={expires} onChange={(e) => setExpires(Number(e.target.value))}
                 style={{flex:1, accentColor:'var(--accent)'}}/>
          <span className="tabular" style={{minWidth: 64, textAlign:'right', font:'500 12.5px JetBrains Mono', color:'var(--text)'}}>{human}</span>
        </div>

        <div className="fci-presign-url">
          <span className="scheme">https</span><span>://</span>
          <span className="host">localhost:4566</span>
          <span className="path">/{target?.bucket}/{target?.key}</span>
          <br /><span className="q">?X-Amz-Algorithm=AWS4-HMAC-SHA256&X-Amz-Credential=floci%2F20251101%2Fus-east-1%2Fs3%2Faws4_request&X-Amz-Date=20251101T120000Z&X-Amz-Expires={expires}&X-Amz-SignedHeaders=host&X-Amz-Signature={Math.random().toString(16).slice(2, 26)}{Math.random().toString(16).slice(2, 26)}</span>
        </div>
      </div>
      <div className="fci-dialog-ft">
        <span className="left" style={{display:'flex',alignItems:'center',gap:6}}>
          <Icon name="lock" size={11} /> Signed locally by Floci — never sent to AWS.
        </span>
        <div style={{display:'flex', gap:8}}>
          <Button variant="ghost" onClick={onClose}>Close</Button>
          <Button variant="primary" icon="copy" onClick={() => { navigator.clipboard?.writeText(url); window.fciToast?.({ tone: 'ok', title: 'Presigned URL copied', body: `Valid for ${human}` }); onClose(); }}>Copy URL</Button>
        </div>
      </div>
    </Dialog>
  );
}

// ── Error-as-explainer banner ───────────────────────────────────────────────
const __ERR_CSS = `
  .fci-err-banner { display:flex; gap:12px; padding: 12px 14px; background:
    linear-gradient(180deg, color-mix(in oklab, var(--warn) 8%, var(--surface)), var(--surface));
    border:1px solid color-mix(in oklab, var(--warn) 30%, var(--border));
    border-radius: 10px; margin: 0 0 12px;
    animation: fci-rise .25s cubic-bezier(.2,.7,.2,1); }
  .fci-err-banner .ico { width:30px; height:30px; flex-shrink:0; border-radius: 7px;
    background: var(--warn-soft); color: color-mix(in oklab, var(--warn) 40%, var(--text));
    display:flex; align-items:center; justify-content:center; }
  .fci-err-banner .body { flex:1; min-width:0; }
  .fci-err-banner h4 { font: 600 13px/1.3 "Geist"; color: var(--text); margin: 1px 0 2px; }
  .fci-err-banner p { font: 12.5px/1.5 "Geist"; color: var(--text-1); margin: 0; max-width: 80ch; }
  .fci-err-banner p code { background: var(--surface-3); padding: 1px 5px; border-radius: 3px; font: 11.5px/1 "JetBrains Mono"; color: var(--text); }
  .fci-err-banner .why { font: 11.5px/1.4 "Geist"; color: var(--text-muted); margin-top: 6px;
    border-left: 2px solid color-mix(in oklab, var(--warn) 50%, var(--border)); padding-left: 8px; }
  .fci-err-banner .why b { color: var(--accent-text); font-weight: 600; }
  .fci-err-banner .actions { display:flex; gap: 6px; margin-top: 8px; }
  .fci-err-banner .close { margin-left:auto; }
`;
function ErrorExplainer({ onDismiss }) {
  return (
    <>
      <style>{__ERR_CSS}</style>
      <div className="fci-err-banner">
        <div className="ico"><Icon name="alert" size={15} stroke={2}/></div>
        <div className="body">
          <h4>CORS preflight failed for <code>OPTIONS https://localhost:4566/floci-images-dev</code></h4>
          <p>Floci doesn't expose CORS headers by default — your browser blocked the request before it reached the emulator.</p>
          <div className="why">
            <b>Why this happens in Floci:</b> the bundled UI proxy already handles CORS in default mode. If you're hitting Floci directly from a different origin in your own app, either run behind the proxy, or set <code>FLOCI_CORS_ORIGINS</code> on container start. <a href="#" style={{color:'var(--accent-text)'}}>See setup docs →</a>
          </div>
          <div className="actions">
            <Button variant="default" size="sm" icon="external">Open docs</Button>
            <Button variant="ghost" size="sm" icon="copy">Copy env var</Button>
          </div>
        </div>
        <Button variant="ghost" size="icon-sm" className="close" onClick={onDismiss} aria-label="Dismiss">
          <Icon name="x" size={13}/>
        </Button>
      </div>
    </>
  );
}

// ── S3 Bucket Detail / Object Browser ───────────────────────────────────────
function S3BucketDetail({ bucket, prefix = '', onNavigate, openSdk, endpoint }) {
  const objs = React.useMemo(() => getObjects(bucket, prefix), [bucket, prefix]);
  const [search, setSearch] = React.useState('');
  const [sort, setSort] = React.useState({ key: 'name', dir: 'asc' });
  const [selected, setSelected] = React.useState(null);
  const [presignTarget, setPresignTarget] = React.useState(null);
  const [drag, setDrag] = React.useState(false);
  const [upload, setUpload] = React.useState(null);
  const [showError, setShowError] = React.useState(false);
  const dragCounter = React.useRef(0);

  // Reset slide-out panel + presign target when navigating prefixes/buckets.
  React.useEffect(() => { setSelected(null); setPresignTarget(null); }, [bucket, prefix]);

  const filtered = objs.filter((o) => !search || o.name.toLowerCase().includes(search.toLowerCase()));
  // folders first, then by sort key
  const sorted = [...filtered].sort((a, b) => {
    if (a.type === 'folder' && b.type !== 'folder') return -1;
    if (b.type === 'folder' && a.type !== 'folder') return 1;
    if (sort.key === 'name') return sort.dir === 'asc' ? a.name.localeCompare(b.name) : b.name.localeCompare(a.name);
    if (sort.key === 'size') return sort.dir === 'asc' ? (a.size||0) - (b.size||0) : (b.size||0) - (a.size||0);
    if (sort.key === 'modified') return sort.dir === 'asc' ? new Date(a.modified||0) - new Date(b.modified||0) : new Date(b.modified||0) - new Date(a.modified||0);
    return 0;
  });
  const toggleSort = (k) => setSort((s) => s.key === k ? ({ key: k, dir: s.dir === 'asc' ? 'desc' : 'asc' }) : ({ key: k, dir: 'asc' }));
  const SortArrow = ({ k }) => sort.key === k ? <Icon name={sort.dir === 'asc' ? 'arrowup' : 'arrowdown'} size={11} /> : null;

  // Path segments for crumb-style nav
  const segments = (prefix || '').split('/').filter(Boolean);

  // Drag/drop handlers
  const onDragEnter = (e) => { e.preventDefault(); dragCounter.current++; setDrag(true); };
  const onDragLeave = (e) => { e.preventDefault(); dragCounter.current--; if (dragCounter.current <= 0) { dragCounter.current = 0; setDrag(false); } };
  const onDragOver  = (e) => { e.preventDefault(); };
  const onDrop = (e) => {
    e.preventDefault();
    dragCounter.current = 0;
    setDrag(false);
    const file = e.dataTransfer.files?.[0];
    simulateUpload(file?.name || 'screenshot-2025-11-01.png', file?.size || 142_812);
  };
  const simulateUpload = (name, size) => {
    setUpload({ name, size, pct: 0 });
    let pct = 0;
    const i = setInterval(() => {
      pct = Math.min(100, pct + 6 + Math.random() * 10);
      setUpload((u) => u ? { ...u, pct: Math.round(pct) } : null);
      if (pct >= 100) {
        clearInterval(i);
        setTimeout(() => {
          setUpload(null);
          window.fciToast?.({ tone: 'ok', title: 'Uploaded', body: `${name} added to ${bucket}` });
        }, 500);
      }
    }, 220);
  };

  // Stats — total size + object count (for current prefix view, files only)
  const fileObjs = objs.filter((o) => o.type !== 'folder');
  const totalSize = fileObjs.reduce((a, o) => a + (o.size || 0), 0);

  return (
    <>
      <style>{window.__PAGE_CSS}</style>
      <style>{window.__S3_CSS}</style>
      <style>{__S3_DETAIL_CSS}</style>
      <style>{__OBJ_PANEL_CSS}</style>
      <div className="fci-pg fci-page">
        <div className="fci-pg-hd">
          <div>
            <h1 style={{display:'flex', alignItems:'center', gap:10}}>
              <Icon name="bucket" size={20} style={{color:'var(--accent)'}} />
              <span className="mono" style={{fontSize:18, fontWeight:600}}>{bucket}</span>
              <Badge tone="ghost" size="sm">us-east-1</Badge>
            </h1>
            <p>Object storage · Path-style: <span className="mono" style={{color:'var(--text-1)'}}>http://localhost:4566/{bucket}/&lt;key&gt;</span></p>
          </div>
          <div className="actions">
            <Button variant="ghost" icon="alert" onClick={() => setShowError((s) => !s)}>{showError ? 'Hide error demo' : 'Demo error'}</Button>
            <Button variant="ghost" icon="terminal" onClick={() => openSdk({ kind: 's3-bucket', bucket })}>SDK snippet</Button>
            <Button variant="default" icon="upload" onClick={() => simulateUpload('screenshot.png', 240_119)}>Upload</Button>
            <Button variant="primary" icon="plus">New folder</Button>
          </div>
        </div>

        {/* Stat strip */}
        <div className="fci-bd-strip">
          <div className="item"><span className="k">Objects</span><span className="v">{fileObjs.length.toLocaleString()}</span></div>
          <div className="item"><span className="k">Size</span><span className="v">{fmtBytes(totalSize)}</span></div>
          <div className="item"><span className="k">Versioning</span><span className="v"><Icon name="info" size={11} style={{color:'var(--text-muted)'}}/>Disabled</span></div>
          <div className="item"><span className="k">Encryption</span><span className="v"><Icon name="shieldCheck" size={11} style={{color:'var(--ok)'}}/> AES-256</span></div>
          <div className="item"><span className="k">Public access</span><span className="v"><Icon name="lock" size={11} style={{color:'var(--ok)'}}/> Blocked</span></div>
          <div className="grow" />
          <div className="item"><span className="k">Created</span><span className="v">Oct 21, 2025</span></div>
        </div>

        {/* Path navigator */}
        <div className="fci-bd-path">
          <span className="seg" data-cur={!prefix ? 1 : 0} onClick={() => onNavigate({ page:'service', service:'s3', bucket })}>
            <Icon name="bucket" size={11} style={{display:'inline-block', verticalAlign:'-1px', marginRight:4, color:'var(--accent)'}}/>
            {bucket}
          </span>
          {segments.map((s, i) => {
            const sub = segments.slice(0, i + 1).join('/') + '/';
            const cur = i === segments.length - 1;
            return (
              <React.Fragment key={i}>
                <span className="sep">/</span>
                <span className="seg" data-cur={cur ? 1 : 0} onClick={() => !cur && onNavigate({ page: 'service', service: 's3', bucket, prefix: sub })}>{s}</span>
              </React.Fragment>
            );
          })}
        </div>

        {showError && <ErrorExplainer onDismiss={() => setShowError(false)} />}

        {/* Toolbar */}
        <div className="fci-toolbar">
          <div className="search">
            <Icon name="search" size={13} style={{color:'var(--text-muted)'}} />
            <input placeholder="Filter objects in this prefix…" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <Button variant="ghost" icon="filter">Storage class</Button>
          <div className="grow" />
          <span style={{fontSize:12, color:'var(--text-muted)'}}><span className="tabular">{sorted.length}</span> items</span>
        </div>

        {/* Upload progress */}
        {upload && (
          <div className="fci-upload-bar">
            <Icon name="uploadCloud" size={16} style={{color:'var(--accent-text)'}}/>
            <div className="label">{upload.name}</div>
            <span className="tabular" style={{font:'500 11.5px JetBrains Mono', color:'var(--accent-text)', minWidth:32, textAlign:'right'}}>{upload.pct}%</span>
            <div className="progress"><i style={{width: upload.pct + '%'}} /></div>
            <span className="tabular" style={{font:'11.5px Geist', color:'var(--accent-text)', minWidth: 56, textAlign:'right'}}>{fmtBytes(upload.size)}</span>
          </div>
        )}

        {/* Table with drag-drop */}
        <div className="fci-dd-zone" data-drag={drag ? 1 : 0}
             onDragEnter={onDragEnter} onDragLeave={onDragLeave} onDragOver={onDragOver} onDrop={onDrop}>
          <div className="fci-dd-overlay">
            <div className="pill">
              <div className="ico"><Icon name="uploadCloud" size={20}/></div>
              <div>
                <div className="title">Drop to upload</div>
                <div className="sub">to <span className="mono">{bucket}/{prefix}</span></div>
              </div>
            </div>
          </div>

          {sorted.length === 0 ? (
            <EmptyState
              size="inline"
              icon="uploadCloud"
              title="This prefix is empty"
              description="Drag files anywhere on this list, or use the Upload button above."
              primaryAction={{ label: 'Upload file', icon: 'upload', onClick: () => simulateUpload('first-object.png', 84_211) }}
              cliCommand={`aws --endpoint-url http://localhost:4566 s3 cp ./file.png s3://${bucket}/${prefix || ''}file.png`}
            />
          ) : (
            <div className="fci-table-wrap">
              <table className="fci-table">
                <thead>
                  <tr>
                    <th><span className="sort" onClick={() => toggleSort('name')}>Name <SortArrow k="name" /></span></th>
                    <th className="right"><span className="sort" onClick={() => toggleSort('size')}>Size <SortArrow k="size" /></span></th>
                    <th className="right"><span className="sort" onClick={() => toggleSort('modified')}>Last modified <SortArrow k="modified" /></span></th>
                    <th>Storage class</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {sorted.map((o) => (
                    <tr key={o.name} onClick={() => o.type === 'folder'
                      ? onNavigate({ page:'service', service:'s3', bucket, prefix: (prefix||'') + o.name })
                      : setSelected(o)}>
                      <td>
                        <div className="fci-obj-name">
                          <ObjectIcon obj={o} size={15} />
                          <span className={"label " + (o.type === 'folder' ? 'folder' : '')}>
                            {o.name}
                          </span>
                        </div>
                      </td>
                      <td className="right muted">{o.type === 'folder' ? '—' : fmtBytes(o.size)}</td>
                      <td className="right muted">{o.type === 'folder' ? '—' : fmtRel(o.modified)}</td>
                      <td>
                        {o.type !== 'folder' && <span className="fci-storage-pill" data-c={o.storage}>{o.storage}</span>}
                      </td>
                      <td className="right">
                        {o.type !== 'folder' && (
                          <span className="row-actions">
                            <Tooltip content="Presigned URL"><Button variant="ghost" size="icon-sm" onClick={(e) => { e.stopPropagation(); setPresignTarget({ bucket, key: (prefix||'') + o.name }); }}><Icon name="presign" size={13}/></Button></Tooltip>
                            <Tooltip content="Copy key"><Button variant="ghost" size="icon-sm" onClick={(e) => { e.stopPropagation(); navigator.clipboard?.writeText((prefix||'') + o.name); window.fciToast?.({ tone:'ok', title:'Key copied' }); }}><Icon name="copy" size={13}/></Button></Tooltip>
                            <Tooltip content="More"><Button variant="ghost" size="icon-sm" onClick={(e) => e.stopPropagation()}><Icon name="more" size={13}/></Button></Tooltip>
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="fci-table-ft">
                <span><span className="tabular">{fileObjs.length}</span> objects · {fmtBytes(totalSize)} · {sorted.filter((s) => s.type === 'folder').length} prefixes</span>
                <span style={{display:'flex', alignItems:'center', gap:6}}>
                  <kbd>↑</kbd><kbd>↓</kbd> navigate &nbsp; <kbd>↵</kbd> open
                </span>
              </div>
            </div>
          )}
        </div>
      </div>

      <ObjectDetailPanel
        object={selected}
        bucket={bucket}
        prefix={prefix}
        onClose={() => setSelected(null)}
        openPresign={(t) => setPresignTarget(t)}
        openSdk={openSdk}
      />
      <PresignDialog open={!!presignTarget} target={presignTarget}
                     onClose={() => setPresignTarget(null)} endpoint={endpoint} />
    </>
  );
}

Object.assign(window, { S3BucketDetail, ObjectDetailPanel, PresignDialog, ErrorExplainer });
