// components.jsx — primitives: Icon set, Button, Badge, Card, Kbd, Dialog,
// StatusDot, Tooltip. Reusable across pages.

// ── Icons ────────────────────────────────────────────────────────────────────
// Inlined Lucide-style line icons. 1.5px strokes for crispness; sized via the
// wrapping <Icon size>. Adding icons here is the only way to ship more — never
// hand-draw SVGs in pages.
const ICON_PATHS = {
  // navigation / services
  layout:      "M3 4h18v6H3zM3 14h10v6H3zM17 14h4v6h-4z",
  bucket:      "M3 7l9-4 9 4M3 7l9 5 9-5M3 7v10l9 5 9-5V7M12 12v10",
  queue:       "M3 6h18M3 12h18M3 18h18",
  database:    "M4 6c0-1.7 3.6-3 8-3s8 1.3 8 3v12c0 1.7-3.6 3-8 3s-8-1.3-8-3zM4 6c0 1.7 3.6 3 8 3s8-1.3 8-3M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3",
  cpu:         "M5 7a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2zM9 9h6v6H9zM9 1v3M15 1v3M9 20v3M15 20v3M1 9h3M1 15h3M20 9h3M20 15h3",
  network:    "M12 2v8M12 14v8M2 12h8M14 12h8M5.6 5.6l5.6 5.6M12.8 12.8l5.6 5.6M18.4 5.6l-5.6 5.6M11.2 12.8l-5.6 5.6",
  shield:      "M12 3l8 3v6c0 5-3.5 8.5-8 9.5C7.5 20.5 4 17 4 12V6z",
  chart:       "M3 21V5M3 21h18M7 16v-5M11 16V8M15 16v-7M19 16v-3",
  brain:       "M9 3a3 3 0 0 0-3 3 3 3 0 0 0-2 5 3 3 0 0 0 1 4 3 3 0 0 0 4 4h0a3 3 0 0 0 3-3V3zM15 3a3 3 0 0 1 3 3 3 3 0 0 1 2 5 3 3 0 0 1-1 4 3 3 0 0 1-4 4h0a3 3 0 0 1-3-3V3z",
  globe:       "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18",
  dotsh:       "M5 12h.01M12 12h.01M19 12h.01",
  // top bar / shell
  search:      "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM16 16l5 5",
  command:     "M9 6V4a2 2 0 0 1 2-2 2 2 0 0 1 2 2v2M15 6V4a2 2 0 0 1 2-2 2 2 0 0 1 2 2v2M6 9H4a2 2 0 0 1-2-2 2 2 0 0 1 2-2h2M6 15H4a2 2 0 0 0-2 2 2 2 0 0 0 2 2h2M9 18v2a2 2 0 0 0 2 2 2 2 0 0 0 2-2v-2M15 18v2a2 2 0 0 0 2 2 2 2 0 0 0 2-2v-2M18 9h2a2 2 0 0 0 2-2 2 2 0 0 0-2-2h-2M18 15h2a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-2M6 6h12v12H6z",
  settings:    "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM19.4 15a1.7 1.7 0 0 0 .4 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.9-.4 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.9.4l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .4-1.9 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.4-1.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.9.4h0a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.9-.4l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.4 1.9v0a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z",
  chevdown:    "M6 9l6 6 6-6",
  chevright:   "M9 6l6 6-6 6",
  chevleft:    "M15 6l-6 6 6 6",
  chevup:      "M6 15l6-6 6 6",
  collapse:    "M21 3v18M16 9l-4 3 4 3M3 6h9M3 12h7M3 18h9",
  github:      "M9 19c-5 1.5-5-2.5-7-3m14 6v-3.9a3.4 3.4 0 0 0-.9-2.6c3 -.3 6.2-1.5 6.2-6.6 0-1.4-.5-2.6-1.4-3.5.4-1 .4-2.4-.2-3.6 0 0-1.1-.3-3.7 1.4-2.2-.6-4.6-.6-6.8 0C7.6.4 6.5.7 6.5.7c-.6 1.2-.6 2.5-.2 3.6A5 5 0 0 0 5 7.7c0 5.1 3.2 6.3 6.2 6.6-.4.3-.7.8-.8 1.5-.7.4-2.6 1-3.7-1.2 0 0-.7-1.2-1.9-1.3 0 0-1.2 0-.1.7 0 0 .8.3 1.3 1.7 0 0 .7 2.3 4.4 1.5 0 .9 0 1.7 0 2",
  sun:         "M12 3v2M12 19v2M5.2 5.2l1.4 1.4M17.4 17.4l1.4 1.4M3 12h2M19 12h2M5.2 18.8l1.4-1.4M17.4 6.6l1.4-1.4M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z",
  moon:        "M21 14.5A9 9 0 1 1 9.5 3 7 7 0 0 0 21 14.5z",
  star:        "M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z",
  // dashboard / actions
  bolt:        "M13 2L4 14h7l-1 8 9-12h-7l1-8z",
  plus:        "M12 5v14M5 12h14",
  download:    "M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3",
  upload:      "M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12",
  copy:        "M9 9V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-4M3 11a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z",
  check:       "M5 12l5 5L20 7",
  x:           "M18 6L6 18M6 6l12 12",
  arrowup:     "M12 19V5M5 12l7-7 7 7",
  arrowdown:   "M12 5v14M5 12l7 7 7-7",
  arrowright:  "M5 12h14M13 5l7 7-7 7",
  filter:      "M3 5h18l-7 9v6l-4-2v-4z",
  refresh:     "M21 12a9 9 0 1 1-3.4-7M21 3v6h-6",
  trash:       "M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M10 11v6M14 11v6M5 6l1 14a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2l1-14",
  external:    "M15 3h6v6M21 3l-9 9M19 14v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h5",
  link:        "M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1",
  info:        "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 8h0M11 12h1v5h1",
  alert:       "M12 9v4M12 17h0M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z",
  clock:       "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5l3 2",
  activity:    "M3 12h4l3-8 4 16 3-8h4",
  terminal:    "M4 6l4 4-4 4M12 14h6",
  folder:      "M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z",
  archive:     "M3 5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v3H3zM4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8M10 13h4",
  globe2:      "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3a14 14 0 0 1 0 18",
  vote:        "M7 11l3 3 7-7M5 19h14",
  send:        "M4 12l16-8-6 18-3-7z",
  more:        "M5 12h.01M12 12h.01M19 12h.01",
  spark:       "M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2 2M16.4 16.4l2 2M5.6 18.4l2-2M16.4 7.6l2-2",
  // R2 additions
  file:        "M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9zM14 3v6h6",
  fileText:    "M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9zM14 3v6h6M8 13h8M8 17h6",
  fileImage:   "M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9zM14 3v6h6M10 13a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0M19 17l-3.5-4.5L11 18l-2-2-3 3",
  fileCode:    "M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9zM14 3v6h6M9 13l-2 2 2 2M15 13l2 2-2 2",
  fileJson:    "M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9zM14 3v6h6M9 17v-3a1 1 0 0 0-1-1M15 11v3a1 1 0 0 0 1 1",
  fileVideo:   "M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9zM14 3v6h6M10 14l4 2.5-4 2.5z",
  fileZip:     "M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9zM14 3v6h6M11 3v2M11 7v2M11 11v2M11 15h2v3h-2z",
  folderBack:  "M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM14 12H8M11 9l-3 3 3 3",
  hourglass:   "M5 22h14M5 2h14M17 22v-4a5 5 0 0 0-1.5-3.5L13 12l2.5-2.5A5 5 0 0 0 17 6V2M7 2v4a5 5 0 0 0 1.5 3.5L11 12l-2.5 2.5A5 5 0 0 0 7 18v4",
  eye:         "M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z",
  eyeOff:      "M9.9 5a9 9 0 0 1 2.1-.2c6.5 0 10 7.2 10 7.2a17 17 0 0 1-2.6 3.7M6.6 6.6A17 17 0 0 0 2 12s3.5 7 10 7a9 9 0 0 0 4-1M14 14a3 3 0 1 1-4-4M3 3l18 18",
  redrive:     "M3 12a9 9 0 0 1 15.4-6.4M21 12a9 9 0 0 1-15.4 6.4M21 4v6h-6M3 20v-6h6",
  play:        "M7 4l13 8-13 8z",
  pause:       "M7 4h4v16H7zM13 4h4v16h-4z",
  zap:         "M13 2L4 14h7l-1 8 9-12h-7l1-8z",
  snowflake:   "M12 2v20M2 12h20M4.5 4.5l15 15M19.5 4.5l-15 15M12 5l-2-2M12 5l2-2M12 19l-2 2M12 19l2 2M5 12l-2-2M5 12l-2 2M19 12l2-2M19 12l2 2",
  cloud:       "M18 10a5 5 0 1 0-9.9-1.1A4 4 0 0 0 7 17h11a4 4 0 0 0 0-7z",
  uploadCloud: "M16 16l-4-4-4 4M12 12v9M20.4 14.5a5 5 0 0 0-1.4-9.5h-1.3A8 8 0 1 0 4 15.3",
  presign:     "M21 11.5a8.4 8.4 0 0 1-8.4 8.4 8.4 8.4 0 0 1-3.6-.8L3 21l1.9-6A8.4 8.4 0 1 1 21 11.5zM10 10h.01M14 10h.01M9 14a3 3 0 0 0 6 0",
  lock:        "M5 11V8a7 7 0 0 1 14 0v3M5 11h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2zM12 16v3",
  unlock:      "M19 11V8a7 7 0 0 0-13.6-2M5 11h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2z",
  scale:       "M6 3h12M9 3v18M15 3v18M3 7l6 12M21 7l-6 12",
  wave:        "M3 12c2-3 4-3 6 0s4 3 6 0 4-3 6 0",
  shieldCheck: "M12 3l8 3v6c0 5-3.5 8.5-8 9.5C7.5 20.5 4 17 4 12V6zM9 12l2 2 4-4",
  inbox:       "M3 12h6l2 3h2l2-3h6M3 12V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v7M3 12v7a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7",
  msgSquare:   "M3 6a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H8l-5 4z",
  list:        "M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01",
  grid:        "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",
  arrowleft:   "M19 12H5M12 19l-7-7 7-7",
  packageOpen: "M21 8l-9 4-9-4M21 8v8l-9 4-9-4V8M21 8l-9-5-9 5",
  // sidebar group icons (lucide-ish)
  group_compute: "M7 4h10a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM10 8h4M10 12h4M10 16h4",
  group_storage: "M3 6a9 3 0 1 0 18 0 9 3 0 1 0-18 0v12a9 3 0 0 0 18 0V6M3 12a9 3 0 0 0 18 0",
  group_db:      "M4 6a8 3 0 0 0 16 0 8 3 0 0 0-16 0v12a8 3 0 0 0 16 0V6M4 12a8 3 0 0 0 16 0",
  group_msg:     "M21 11.5a8.4 8.4 0 0 1-1 4 8 8 0 0 1-7 4 8.4 8.4 0 0 1-4-1L3 20l1.5-6a8.4 8.4 0 0 1-1-4 8 8 0 0 1 4-7 8.4 8.4 0 0 1 4-1h.5a8 8 0 0 1 8 8z",
  group_net:     "M4 16h16M4 8h16M9 4l-3 16M18 4l-3 16",
  group_sec:     "M12 2 3 6v6c0 5 4 8.5 9 10 5-1.5 9-5 9-10V6z",
  group_analytics:"M3 3v18h18M7 15l3-3 4 4 6-7",
  group_ml:      "M12 5a3 3 0 0 0-3 3v.5a3 3 0 0 0-2 5.5 3 3 0 0 0 5 3v.5a3 3 0 0 0 6 0V14a3 3 0 0 0 0-6V8a3 3 0 0 0-6 0V5z",
  group_other:   "M5 7h14M5 12h14M5 17h14",
};

function Icon({ name, size = 16, stroke = 1.6, style, className }) {
  const d = ICON_PATHS[name];
  if (!d) return <span style={{display:'inline-block',width:size,height:size,...style}} />;
  return (
    <svg
      width={size} height={size} viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth={stroke}
      strokeLinecap="round" strokeLinejoin="round"
      className={className}
      style={{display:'block', flexShrink:0, ...style}}>
      <path d={d} />
    </svg>
  );
}

// ── Button ───────────────────────────────────────────────────────────────────
const __BUTTON_CSS = `
  .fci-btn { -webkit-appearance:none; appearance:none; display:inline-flex; align-items:center; justify-content:center;
    gap:6px; height:32px; padding:0 12px; border-radius:7px; font:500 13px/1 "Geist", system-ui, sans-serif;
    border:1px solid transparent; background:transparent; color:var(--text); cursor:default; transition: background .12s, border-color .12s, transform .12s, box-shadow .12s;
    white-space:nowrap; user-select:none; }
  .fci-btn[data-size="sm"] { height:28px; padding:0 10px; font-size:12.5px; border-radius:6px; }
  .fci-btn[data-size="lg"] { height:38px; padding:0 16px; font-size:14px; border-radius:8px; }
  .fci-btn[data-size="icon"] { width:30px; height:30px; padding:0; border-radius:7px; }
  .fci-btn[data-size="icon-sm"] { width:26px; height:26px; padding:0; border-radius:6px; }

  /* Primary — peach */
  .fci-btn[data-variant="primary"] { background:var(--accent); color:var(--accent-fg); border-color: color-mix(in oklab, var(--accent) 80%, black 10%); box-shadow: var(--shadow-1), inset 0 1px 0 rgba(255,255,255,.18); }
  .fci-btn[data-variant="primary"]:hover { background:var(--accent-hover); }
  .fci-btn[data-variant="primary"]:active { background:var(--accent-press); transform: translateY(.5px); }

  /* Default — subtle bordered */
  .fci-btn[data-variant="default"] { background:var(--surface); border-color:var(--border); color:var(--text); box-shadow: var(--shadow-1); }
  .fci-btn[data-variant="default"]:hover { background:var(--surface-2); border-color:var(--border-strong); }

  /* Ghost */
  .fci-btn[data-variant="ghost"] { background:transparent; color:var(--text-1); }
  .fci-btn[data-variant="ghost"]:hover { background:var(--surface-3); color:var(--text); }

  /* Subtle (filled, no border) */
  .fci-btn[data-variant="subtle"] { background:var(--surface-3); color:var(--text); }
  .fci-btn[data-variant="subtle"]:hover { background:color-mix(in oklab, var(--surface-3) 70%, var(--border-strong)); }

  /* Outline */
  .fci-btn[data-variant="outline"] { background:transparent; border-color:var(--border-strong); color:var(--text); }
  .fci-btn[data-variant="outline"]:hover { background:var(--surface-2); }

  /* Danger */
  .fci-btn[data-variant="danger"] { background:transparent; color:var(--err); border-color:transparent; }
  .fci-btn[data-variant="danger"]:hover { background:var(--err-soft); }

  .fci-btn:disabled { opacity:.5; pointer-events:none; }
`;
function Button({ variant = 'default', size, icon, iconRight, children, ...props }) {
  return (
    <button {...props} className={"fci-btn " + (props.className || '')}
            data-variant={variant} data-size={size}>
      {icon && <Icon name={icon} size={size === 'sm' ? 13 : 15} />}
      {children}
      {iconRight && <Icon name={iconRight} size={size === 'sm' ? 13 : 15} />}
    </button>
  );
}

// ── Badge ────────────────────────────────────────────────────────────────────
const __BADGE_CSS = `
  .fci-badge { display:inline-flex; align-items:center; gap:5px; height:20px; padding:0 7px;
    border-radius:5px; font:500 11px/1 "Geist", system-ui, sans-serif; letter-spacing:.01em;
    background:var(--surface-3); color:var(--text-1); border:1px solid var(--border-soft); }
  .fci-badge[data-tone="accent"] { background:var(--accent-soft); color:var(--accent-text); border-color:var(--accent-soft-border); }
  .fci-badge[data-tone="ok"]     { background:var(--ok-soft); color:color-mix(in oklab, var(--ok) 70%, var(--text)); border-color:var(--ok-soft-border); }
  .fci-badge[data-tone="warn"]   { background:var(--warn-soft); color:color-mix(in oklab, var(--warn) 50%, var(--text)); border-color: color-mix(in oklab, var(--warn) 30%, var(--border)); }
  .fci-badge[data-tone="err"]    { background:var(--err-soft); color:var(--err); border-color: color-mix(in oklab, var(--err) 30%, var(--border)); }
  .fci-badge[data-tone="info"]   { background:var(--info-soft); color:color-mix(in oklab, var(--info) 60%, var(--text)); border-color: color-mix(in oklab, var(--info) 30%, var(--border)); }
  .fci-badge[data-tone="ghost"]  { background:transparent; border-color:var(--border); color:var(--text-muted); }
  .fci-badge[data-size="sm"] { height:18px; font-size:10.5px; padding:0 6px; }
`;
function Badge({ tone, size, children, dot, icon }) {
  return (
    <span className="fci-badge" data-tone={tone} data-size={size}>
      {dot && <span style={{
        width:6, height:6, borderRadius:99,
        background: dot === 'ok' ? 'var(--ok)' : dot === 'warn' ? 'var(--warn)' : dot === 'err' ? 'var(--err)' : 'var(--accent)',
      }} />}
      {icon && <Icon name={icon} size={11} />}
      {children}
    </span>
  );
}

// ── StatusDot ────────────────────────────────────────────────────────────────
function StatusDot({ status = 'ok', size = 8, pulse = true }) {
  const color = { ok: 'var(--ok)', warn: 'var(--warn)', err: 'var(--err)', off: 'var(--text-faint)' }[status];
  return (
    <span aria-label={status} style={{ position:'relative', display:'inline-block', width:size, height:size, flexShrink:0 }}>
      <span style={{ position:'absolute', inset:0, borderRadius:99, background: color }} className={pulse && status === 'ok' ? 'fci-pulse' : ''} />
    </span>
  );
}

// ── Tooltip — minimal, on hover ─────────────────────────────────────────────
const __TIP_CSS = `
  .fci-tip-host { position:relative; display:inline-flex; }
  .fci-tip { position:absolute; pointer-events:none; opacity:0; transform:translateY(-2px);
    transition:opacity .12s, transform .12s; z-index:200;
    background: oklch(0.18 0.02 260); color: oklch(0.96 0.005 80);
    border-radius:6px; padding:6px 9px; font:500 11.5px/1.35 "Geist", system-ui, sans-serif;
    box-shadow: var(--shadow-3); white-space:nowrap; }
  [data-theme="dark"] .fci-tip { background: oklch(0.98 0.005 70); color: oklch(0.2 0.012 70); }
  .fci-tip[data-side="bottom"] { top: calc(100% + 6px); left:50%; transform: translate(-50%, -2px); }
  .fci-tip[data-side="top"]    { bottom: calc(100% + 6px); left:50%; transform: translate(-50%, 2px); }
  .fci-tip-host:hover .fci-tip { opacity:1; transform: translate(-50%, 0); }
`;
function Tooltip({ children, content, side = 'bottom' }) {
  return (
    <span className="fci-tip-host">
      {children}
      <span className="fci-tip" data-side={side}>{content}</span>
    </span>
  );
}

// ── Card ────────────────────────────────────────────────────────────────────
const __CARD_CSS = `
  .fci-card { background:var(--surface); border:1px solid var(--border-soft); border-radius:var(--radius-lg);
    box-shadow: var(--shadow-1); }
  .fci-card[data-elev="2"] { box-shadow: var(--shadow-2); }
  .fci-card-hd { padding: 14px 16px 10px; display:flex; align-items:center; justify-content:space-between; gap:10px; }
  .fci-card-bd { padding: 0 16px 14px; }
  .fci-card-ft { padding: 10px 16px; border-top:1px solid var(--border-soft); }
  .fci-card-title { font: 600 13px/1.2 "Geist", system-ui, sans-serif; letter-spacing:-.005em; color:var(--text); }
  .fci-card-sub   { font: 12px/1.35 "Geist", system-ui, sans-serif; color:var(--text-muted); margin-top:2px; }
`;

// ── Dialog (lightweight modal) ──────────────────────────────────────────────
const __DIALOG_CSS = `
  .fci-overlay { position:fixed; inset:0; background: color-mix(in oklab, oklch(0.1 0.02 260) 35%, transparent);
    backdrop-filter: blur(4px); -webkit-backdrop-filter: blur(4px); z-index:1000;
    display:flex; align-items:flex-start; justify-content:center; padding:9vh 16px 16px;
    animation: fci-fade .14s ease-out; }
  @keyframes fci-fade { from { opacity:0; } to { opacity:1; } }
  @keyframes fci-pop  { from { opacity:0; transform: translateY(6px) scale(.98); } to { opacity:1; transform: none; } }
  .fci-modal { background:var(--elevated); border:1px solid var(--border); border-radius:var(--radius-xl);
    box-shadow: var(--shadow-pop); width:100%; max-width:640px; overflow:hidden;
    animation: fci-pop .18s cubic-bezier(.2,.7,.2,1); display:flex; flex-direction:column; max-height: 82vh; }
`;

function Dialog({ open, onClose, children, maxWidth = 640 }) {
  React.useEffect(() => {
    if (!open) return;
    const k = (e) => { if (e.key === 'Escape') onClose?.(); };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fci-overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose?.(); }}>
      <div className="fci-modal" style={{ maxWidth }} role="dialog" aria-modal="true">
        {children}
      </div>
    </div>
  );
}

// ── Toast (top edge, like brief asks) ───────────────────────────────────────
const __TOAST_CSS = `
  .fci-toast-wrap { position:fixed; top:14px; left:50%; transform:translateX(-50%); z-index:5000;
    display:flex; flex-direction:column; gap:8px; pointer-events:none; }
  .fci-toast { pointer-events:auto; min-width:280px; max-width:420px; padding:10px 12px;
    background:var(--elevated); border:1px solid var(--border); border-radius:10px;
    box-shadow: var(--shadow-pop); display:flex; align-items:flex-start; gap:10px;
    animation: fci-toast-in .26s cubic-bezier(.2,.7,.2,1); }
  @keyframes fci-toast-in { from { opacity:0; transform: translateY(-12px); } to { opacity:1; transform:none; } }
  .fci-toast[data-tone="ok"]  i { color: var(--ok); }
  .fci-toast[data-tone="err"] i { color: var(--err); }
  .fci-toast[data-tone="info"]i { color: var(--info); }
  .fci-toast-title { font-weight:600; font-size:13px; color:var(--text); }
  .fci-toast-body  { font-size:12.5px; color:var(--text-muted); margin-top:1px; }
`;

const ToastCtx = React.createContext(null);
function ToastHost() {
  const [items, setItems] = React.useState([]);
  React.useEffect(() => {
    window.fciToast = (toast) => {
      const id = Math.random().toString(36).slice(2);
      setItems((xs) => [...xs, { ...toast, id }]);
      setTimeout(() => setItems((xs) => xs.filter((t) => t.id !== id)), toast.duration || 3200);
    };
  }, []);
  return (
    <div className="fci-toast-wrap">
      {items.map((t) => (
        <div key={t.id} className="fci-toast" data-tone={t.tone || 'info'}>
          <i style={{display:'flex'}}><Icon name={t.tone === 'ok' ? 'check' : t.tone === 'err' ? 'alert' : 'info'} size={16} /></i>
          <div>
            <div className="fci-toast-title">{t.title}</div>
            {t.body && <div className="fci-toast-body">{t.body}</div>}
          </div>
        </div>
      ))}
    </div>
  );
}

// ── Inject component CSS ────────────────────────────────────────────────────
const __ALL_CSS = __BUTTON_CSS + __BADGE_CSS + __CARD_CSS + __DIALOG_CSS + __TOAST_CSS + __TIP_CSS;
function ComponentStyles() {
  return <style>{__ALL_CSS}</style>;
}

Object.assign(window, {
  Icon, Button, Badge, StatusDot, Tooltip, Dialog, ToastHost, ComponentStyles,
});
