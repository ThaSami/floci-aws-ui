# Handoff: Floci UI

A complete UI for **Floci**, the open-source local AWS emulator. Three rounds of design covering the app shell, dashboard, S3, SQS, the "coming soon" service stub, and a set of cross-cutting patterns (command palette, SDK snippet dialog, presigned URL dialog, error-as-explainer, reusable empty state).

---

## About these files

The files in this bundle are **design references created in HTML/React-via-Babel** — prototypes showing intended look and behavior. **They are not production code to copy directly.** Your task is to recreate these designs in the target codebase using its established patterns and libraries.

Per the brief, the target implementation stack is:

- **Node 20.20.2** (managed via `nvm`)
- **Next.js 16.2.6** (App Router)
- **React 19.2.4** (Server Components default; mark interactive components `"use client"`)
- **TypeScript**
- **Tailwind CSS 4**
- **shadcn/ui** — Button, Input, Card, Badge, Dialog, DropdownMenu, Sheet, Tabs, Table, Tooltip, Sonner (toasts), Command (⌘K), Breadcrumb, Skeleton, Progress, Sidebar, Alert
- **Lucide React** for icons

### Environment setup

```bash
nvm use 20.20.2          # or: nvm install 20.20.2
npx create-next-app@16.2.6 floci-ui --typescript --tailwind --app
cd floci-ui
npx shadcn@latest init
npx shadcn@latest add button input card badge dialog dropdown-menu sheet tabs table tooltip sonner command breadcrumb skeleton progress sidebar alert
npm i lucide-react
```

Pin versions in `package.json` (Next 16.2.6, React 19.2.4, react-dom 19.2.4). Use the App Router. Most pages are interactive (state-heavy) — mark them `"use client"` at the top; reserve Server Components for static read-only routes (the dashboard hero counter, recent activity feed) if/when you wire real data fetching.

The HTML prototype uses inlined Lucide-style SVG paths and hand-rolled components; in the real codebase, prefer the shadcn equivalents. **Never deviate to Cloudscape, MUI, Ant Design, or other heavy systems.**

## Fidelity

**High-fidelity.** Pixel-perfect mockups with final colors, typography, spacing, and interactions. Lift the exact tokens — colors, type sizes, density, radii — into Tailwind config.

---

## The strategic direction

> Borrow AWS Console's mental model, execute with modern dev-tool polish.

- Same service-first sidebar groupings, breadcrumb resource nav, table-as-primary-view density, action positions (Create top-right, search top-left, region in top bar). **Floci users find their way around in zero seconds.**
- **But never look like AWS Console.** The visual execution is Linear / Vercel / Resend / Mintlify — modern dev-tool, not corporate enterprise.
- **No real AWS-branded service icons.** Use Lucide generics.

---

## Design tokens

### Colors (oklch)

All colors live in `tokens.css` as CSS custom properties under `[data-theme="light"]` and `[data-theme="dark"]`. Port these to Tailwind's `theme.extend.colors` (use `oklch()` directly — Tailwind 4 supports it).

#### Light theme
```
--bg:           oklch(0.975 0.008 70)   /* warm cream background */
--bg-sunken:    oklch(0.955 0.01 70)
--surface:      oklch(0.99 0.005 70)
--surface-2:    oklch(0.97 0.008 70)
--surface-3:    oklch(0.94 0.012 70)
--elevated:     #ffffff

--text:         oklch(0.22 0.012 70)    /* headings */
--text-1:       oklch(0.36 0.012 70)    /* body */
--text-muted:   oklch(0.52 0.012 70)
--text-faint:   oklch(0.65 0.01 70)

--border:       oklch(0.9 0.012 70)
--border-soft:  oklch(0.93 0.01 70)
--border-strong:oklch(0.84 0.014 70)
```

#### Dark theme (deep blue-black, not pure #000)
```
--bg:           oklch(0.12 0.02 260)    /* midnight navy */
--bg-sunken:    oklch(0.09 0.02 260)
--surface:      oklch(0.155 0.022 260)
--surface-2:    oklch(0.18 0.024 260)
--surface-3:    oklch(0.215 0.026 260)
--elevated:     oklch(0.19 0.024 260)

--text:         oklch(0.96 0.005 80)
--text-1:       oklch(0.85 0.008 80)
--text-muted:   oklch(0.65 0.012 250)
--text-faint:   oklch(0.5 0.014 250)

--border:       oklch(0.24 0.026 260)
--border-soft:  oklch(0.2 0.024 260)
--border-strong:oklch(0.3 0.028 260)
```

#### Accent (brand peach — used for CTAs and brand surfaces only, **never status**)
```
--accent:       oklch(0.72 0.13 30)   /* light */
--accent:       oklch(0.76 0.13 35)   /* dark */
--accent-hover: oklch(0.66 0.14 30) / oklch(0.81 0.13 35)
--accent-press: oklch(0.6 0.15 30)  / oklch(0.72 0.14 35)
--accent-soft:  oklch(0.93 0.04 30) / oklch(0.28 0.08 35)
--accent-soft-border: oklch(0.86 0.07 30) / oklch(0.38 0.1 35)
--accent-fg:    oklch(0.99 0.002 70) / oklch(0.15 0.04 35)
--accent-text:  oklch(0.48 0.13 30) / oklch(0.82 0.12 35)
```

#### Status (cool tones — kept far from the warm peach accent)
```
--ok:    oklch(0.66 0.12 165)   /* mint — healthy/active */
--warn:  oklch(0.74 0.13 75)    /* amber — warning */
--err:   oklch(0.6 0.18 25)     /* red — errors, used sparingly */
--info:  oklch(0.66 0.11 230)   /* cool blue — info/method tags */
```

### Typography

- **UI / body:** [Geist](https://fonts.google.com/specimen/Geist), weights 400/500/600/700. **Not Inter.** **Not Amazon Ember.**
- **Code, ARNs, URLs, mono numerics:** [JetBrains Mono](https://fonts.google.com/specimen/JetBrains+Mono), weights 400/500/600.
- Base body: **13.5px / 1.45**, antialiased, `font-feature-settings: "cv11", "ss01", "ss03"`.
- Mono: `font-feature-settings: "ss02", "calt", "liga" 0` (disable arrow ligatures).

#### Type scale (px, all Geist)
| Use                    | Size | Weight | Letter-spacing |
|------------------------|------|--------|----------------|
| Hero stat number       | 56   | 600    | -0.03em        |
| Page title (h1)        | 22   | 600    | -0.015em       |
| Empty-state title (hero)| 32  | 600    | -0.022em       |
| Coming-soon hero (h1)  | 42   | 600    | -0.025em       |
| Section title (h2)     | 14   | 600    | -0.005em       |
| Card title (h3)        | 13   | 600    | -0.005em       |
| Body                   | 13.5 | 400/500| 0              |
| Small / meta           | 12.5 | 500    | 0              |
| Eyebrow / table head   | 11   | 500    | 0.04em (uppercase) |
| Kbd / micro            | 10.5 | 600    | 0.06–0.08em (uppercase) |

### Spacing & radii

- **Density (row height):** **44px tight** is the default. Compact 36px, comfy 52px are exposed in Tweaks for designer control.
- **Radii:** `--radius-xs: 4`, `--radius-sm: 6`, `--radius: 8`, `--radius-lg: 12`, `--radius-xl: 16`. Buttons use 7px; cards use 12px (`-lg`); hero cards use 16px (`-xl`).
- **Sidebar width:** 252px (`--sidebar-w`), 56px collapsed.
- **Top bar height:** 52px (`--topbar-h`).
- **Content max width:** 1280px, gutters 28px.

### Shadows (soft atmospheric, sparing)

```
--shadow-1: 0 1px 0 rgba(20,18,12,.02), 0 1px 2px rgba(20,18,12,.04);
--shadow-2: 0 1px 0 rgba(20,18,12,.02), 0 4px 12px -2px rgba(20,18,12,.06), 0 2px 4px -1px rgba(20,18,12,.04);
--shadow-3: 0 8px 28px -6px rgba(20,18,12,.12), 0 4px 10px -3px rgba(20,18,12,.06);
--shadow-pop: 0 24px 60px -20px rgba(20,18,12,.25), 0 10px 24px -10px rgba(20,18,12,.12);
```
Dark mode uses solid black with higher alpha. Reserve `--shadow-pop` for popovers, dialogs, slide-outs.

### Motion

- **Transitions:** 120–250ms, `cubic-bezier(.2, .7, .2, 1)` (snappy out-quad-ish).
- **Hover drift:** `translateY(-1px)` on resource cards, no shadow growth beyond `--shadow-2 → --shadow-2`.
- **Page-rise:** `0.25s` opacity+translateY(4px → 0) on route change.
- **Toasts:** arrive from the top edge (`translateY(-12px → 0)`), 260ms.
- **Live status pulse:** 2.2s ease-in-out infinite; box-shadow only, no transform.

---

## App Shell

### Sidebar (left)

- Fixed width 252px, full height, `border-right: 1px solid var(--border-soft)`, background `var(--bg-sunken)`.
- **Brand block** at top (52px high, matches top bar): 26×26px gradient logo tile (peach → red-orange) with white "F" centered, brand name "Floci" 14px/600, version "v0.18.3 · local" 10.5px/uppercase/muted below.
- **Filter input** below brand: 30px tall, search icon left, `/` kbd hint right, placeholder "Filter services…". Pressing `/` from anywhere focuses it.
- **"Dashboard"** entry (top-level, not in a group). Active when on dashboard route.
- **Service groups** (9 total, all default-open):
  - Compute, Storage, Database, Messaging, Networking, Security & Identity, Analytics, AI & ML, Developer Tools
  - Each group: 12px Lucide icon + uppercase label + chevron (rotates to collapse).
  - Each service row: 30px tall, padding-left 26px, optional right-side affordance (`Active` mint badge for S3/SQS, or `↑ {count}` vote pill for coming-soon).
  - **Active route** indicator: 3×14px peach pill on the left edge + `var(--accent-soft)` background + `var(--accent-text)` text.
  - **Coming-soon rows** are 100% clickable — they navigate to the stub, not just to a tooltip.
- **Footer** (sticky, `border-top`): 6×9px padded row with [GitHub stars badge `11.4k stars`] + [theme toggle (sun/moon)].

### Top bar (right of sidebar)

- 52px tall, `border-bottom: 1px solid var(--border-soft)`, semi-transparent backdrop blur.
- **Left:** breadcrumb. `Floci › S3 › floci-images-dev › avatars/`. Each segment hover-highlights (`var(--surface-2)`); the current segment is bolder and not clickable.
- **Right (in order):**
  1. **Command palette trigger** — pill-shaped, 30px tall, "Search resources, actions…" placeholder text, `⌘ K` kbd. Opens on click or `⌘K` from anywhere.
  2. **Connection-status pill** — see below.
  3. **Region selector** — globe icon + `us-east-1` mono + chev. Floci runs all regions, so this is more a hint than a real selector.
  4. **Settings gear** — ghost icon button, 30×30px.

### Connection-status pill (the screenshot moment)

- 30px tall, bordered surface, `var(--ok)` dot left with a 2.2s pulse animation.
- **Default state:** dot + `http://localhost:4566` (mono, click-to-edit) + meta `{ms} ms`.
- **Hover:** the `{ms} ms` text swaps for `24 ms · 40 MB · free forever` (Floci's honest brand fuel).
- **Hover popover** (260px, below the pill): card with rows for Status / Response time / Version / Endpoint / Last check, then a horizontal rule, then a spark-icon + `Cold start 24 ms · image 40 MB · free forever` strap.
- Live ms re-rolls every 2.2s with realistic jitter (19–32ms, occasional 60ms blip).
- **Click endpoint** → inline edit with peach border focus ring; Enter or blur commits, toast confirms.

---

## Dashboard

Route: `/`. Two-column layout (1fr + 320px), stacks on `<1100px`.

### Left column

1. **Hero stat card** — peach radial-gradient on warm surface, peach 28px grid overlay clipped to top-right and bottom-left. Eyebrow `TODAY` (peach text, uppercase) + green-mint `• Live` lozenge. Big number `4,521` (56px/600, tabular) with `requests served` (18px muted) inline. Two-line strap: `Cold start 24 ms · image 40 MB · free forever. Floci handled every one of these locally — no cloud, no surprise bill.` Sparkline (gradient-filled) in the top-right at 55% opacity. **The number ticks up every 1.4s with `+1` to `+3`.**

2. **Resource tiles** — 4-col grid (2-col under 1100px). Each tile: 22×22 icon chip + label, big tabular number + colored delta. Currently: Buckets (12 / +2 today), Queues (7 / 3 FIFO), Objects (48,217 / +1.4k), Messages (1,284 / 23 in-flight). Hover: lift 1px + shadow upgrades.

3. **"New to Floci?" panel** — peach-info icon + h3 + `First-run` ghost badge. One paragraph plain-English explainer. Sunken mono code block: `# Run Floci locally — 24ms cold start` then `$ docker run -p 4566:4566 floci/floci:latest` with a Copy button.

4. **Suggested actions section** — h2 `Try this next` + 2-col grid of action cards. Each: 34×34 peach-soft icon chip + h4 + supporting line + outline button `Open S3 →`. Hover lift.

### Right column

1. **Endpoint card** — uppercase eyebrow `ENDPOINT`, mono URL `http://localhost:4566`, ghost button `Get SDK snippet`, then a 2-col mini-grid of Version / Uptime / Region / Latency (live ms with pulse).

2. **Recent activity feed** — h3 `Recent activity` + green `• Live`. Stack of rows: `[METHOD pill] {path} {ms}`. Methods are color-coded: GET=mint, POST=blue-info, PUT=amber, DELETE=red. Paths are mono. Hover row highlights.

---

## S3 — Bucket List

Route: `/s3`. Header h1 `[bucket icon] S3 [Active badge]` + p with the path-style URL pattern. Header actions: **View toggle** segmented control (`With buckets · 12` | `Empty state demo`) + Refresh ghost + SDK snippet ghost + **Create bucket** primary.

### Toolbar

- Left: search box (filter by name).
- Middle: `Region: All` ghost filter.
- Right: `{filtered} of {total}` count.

### Table

Sortable headers (Name / Region / Created / Objects / Size). 44px rows, hover state, row-hover reveals 3 action icon buttons (SDK / copy URL / more). Storage size mono right-aligned.

**Footer strip:** `{N} buckets · {total size}` left, kbd hints right.

### Empty state (the screenshot moment)

Reusable component `<EmptyState>`. Renders a 90px-tall card with peach radial gradient + clipped grid overlay. Centered: 72×72 elevated glyph tile (peach Lucide icon, soft accent halo) → 32px/600 title → 50ch muted description → single big primary CTA → at-the-bottom mono CLI strip with copy button.

For S3: `Create your first bucket` + `aws --endpoint-url http://localhost:4566 s3 mb s3://my-bucket`.

---

## S3 — Bucket Detail / Object Browser

Route: `/s3/{bucket}` (and `/s3/{bucket}?prefix=...`).

### Header

H1: `[bucket icon] {bucket name in mono} {region badge}` + descriptor sub with path-style URL pattern.

Actions: Demo error toggle (ghost) + SDK snippet (ghost) + Upload (default) + New folder (primary).

### Stats strip

Horizontal flex card under the header with vertical-stacked items: **Objects** / **Size** / **Versioning** (info icon + Disabled) / **Encryption** (shield-check + AES-256, mint icon) / **Public access** (lock + Blocked, mint icon) — then `Created` right-aligned.

### Path navigator

A monospace breadcrumb bar in sunken background: `[bucket icon] {bucket} / avatars / 2025-10`. Each segment is its own click-to-jump pill. Current segment in peach.

### Toolbar + table

Filter input + `Storage class` ghost filter + count.

Sortable columns: Name / Size / Last modified / Storage class. **Folders sort first** regardless of column. Type-coloured Lucide icons (folders = peach, images = cool blue, JSON = warm amber, video = purple, text = neutral). Storage-class pills color-coded:
- STANDARD: neutral
- STANDARD_IA: cool blue tint
- ONEZONE_IA: muted cool blue
- GLACIER: deeper blue tint
- DEEP_ARCHIVE: deepest blue tint

Row hover: reveal Presigned / Copy key / More icon actions (use `e.stopPropagation()` so they don't trigger the row).

### Drag-and-drop upload

- Entire table is a drop zone.
- On drag-enter: 2px peach dashed border with soft peach fill (8% accent), a centered "pill" — peach-soft 32×32 icon + `Drop to upload` (14/600) + `to {bucket}/{prefix}` (12 muted, mono).
- On drop: fake an upload — surface a peach upload bar above the table with filename + tabular % + thin progress bar + filesize.
- Real upload progresses 6–16% per 220ms tick. Toast on completion.

### Object detail slide-out

Open by clicking any non-folder row. Right-anchored sheet, `min(560px, 90vw)` wide. Scrim is `oklch(0.1 0.02 260)` at 22% alpha with 2px backdrop-blur. Transform-X slide in 250ms.

**Sections:**
1. **Header** — 36×36 type-coloured icon tile + filename (mono, break-word) + meta line (`{size} · {relative time} · {storage pill}`) + close X.
2. **Actions row** — `Download` default + `Generate presigned URL` default + `Copy key` ghost (icon-only after spacer) + SDK tooltip + Delete tooltip.
3. **Preview** —
   - **Image:** checkerboard transparency background, white centered placeholder card with name+size (real upload pipeline would replace with the actual image).
   - **Text:** sunken mono pre, up to 360px scroll height. Sample text shows real-feeling Floci README content.
   - **JSON:** same as text, with formatted JSON sample.
   - **Video:** placeholder pill `▶ {name} — Video · {size} · click to play`.
   - **Other:** "No inline preview available."
4. **Metadata** — 2-col grid (120px label / mono value): Key, Size (human + raw bytes), Last modified (full datetime), Storage class, ETag (`"3d8a5f29c1e4b6d2..."`), Content-Type, URL.
5. **Tags** — ghost badge row + `Add tag` ghost button.

### Presigned URL dialog

- Title `Generate presigned URL`, sub `Time-limited, signed link.`
- Row 1: **Method** segmented control (GET / PUT / DELETE).
- Row 2: **Expires in** range slider (60s → 7d) with live human-formatted label (right-aligned, mono).
- URL preview block (sunken mono): scheme colorized purple, host neutral, path text-1, query muted — wraps; max-height 120px.
- Footer: `[lock icon] Signed locally by Floci — never sent to AWS.` left + Close ghost + Copy URL primary right.

### Error-as-explainer banner

Toggled with the header's "Demo error" button. Appears above the toolbar with a top-down warning gradient (amber → surface), warning border, soft-amber 30px icon tile, headline `CORS preflight failed for OPTIONS https://localhost:4566/...` (failing request in inline mono code), one-sentence plain explainer, then a `[left-border quote] Why this happens in Floci: ...` callout explaining the **bundled UI proxy already handles CORS in default mode** and the `FLOCI_CORS_ORIGINS` env var, with a docs link in peach. Below: two small actions (`Open docs` default, `Copy env var` ghost). Dismissable.

---

## SQS — Queue List

Route: `/sqs`. Header same shape as S3 list (queue icon, Active badge, descriptor). Toolbar with filter + Type:All. Right-side `• Auto-refresh · 5 s` indicator (mint pulse).

### Table

Columns: Name / Type / Approx. depth (right) / In flight (right) / DLQ / Created (right) / actions.

- **Name:** queue icon (peach) + name + `DLQ` self-badge (warning tone) if `isDlq`.
- **Type:** mono pill — `Standard` neutral or **`FIFO` peach** (in `var(--accent-soft)`).
- **Depth ticker:** every 5s, jitter ±4% of current depth (bigger queues jitter more), rounded. **On each tick:** a 1.8s soft mint flash behind the number + an arrow (▲ amber if up, ▼ mint if down).
- **In flight:** small, muted, with the count bold.
- **DLQ:** if linked, render `→ {dlq-queue-name}` as a subtle text link that navigates to that queue.
- Actions: SDK / Purge / More.

Footer: `{N} queues · {total pending} pending · {in-flight} in flight`.

---

## SQS — Queue Detail (split view)

Route: `/sqs/{queue}`. Header h1: `[queue icon] {queue name in mono} {type badge}`. If DLQ: also `DLQ` warning badge.

Actions: **Redrive messages** default (only if `isDlq`), SDK snippet ghost, Purge ghost.

### Meta strip

Horizontal card under header: **Approx. depth** (with mint pulse), In flight, Visibility timeout (30s), Retention (4 days), URL (mono, small), then right-aligned **Auto-poll** toggle pill (pause/play icon swap).

### Split view (2-col, 1fr / 1.05fr; stacks <1100px)

#### Left panel — Send message

- Header: peach send icon + `Send message` + right-meta `Group ID required · dedupe optional` (FIFO) or `Standard delivery`.
- **Body** textarea (168px min, mono 12.5/1.55, sunken bg). Below: helper line `{N} chars · {bytes} B` + `JSON detected — Floci validates before send`.
- **FIFO-only fields** — Message group ID (required), Deduplication ID (optional placeholder `auto`).
- **Attributes** — repeatable rows: `key | type (String/Number/Binary) | value | ✕`, plus `+ Add attribute` ghost button.
- Footer: Clear ghost + Send message primary (icon `send`).

#### Right panel — Receive · Peek

- Header: peach eye icon + `Receive · Peek` + right-meta `• Long poll · 20 s`.
- Stack of message cards (up to 6, then `+{N} more messages — receive to dequeue`):
  - **Card header:** msg-square icon + mono message ID + optional `group:order-1042` chip + right-aligned relative age.
  - **Body:** sunken mono pre with the formatted body (JSON pretty-printed).
  - **Attribute chips:** small mono `key:value` pills.
  - **Visibility-window indicator:** thin bar (mint → amber gradient as it drains) + label `[hourglass icon] visible in {N}s`. **The bar ticks down every 1s.**
- Empty queue: inline EmptyState (`inbox` icon, "Queue empty", "Send a message from the left…").

---

## Coming-Soon Service (43 services share this layout)

Route: `/{service}` for any non-active service. Two-column (1fr / 320px), stacks <1100px.

### Left — Hero card

- Same peach radial-gradient + clipped grid overlay as the dashboard hero.
- 72×72 elevated peach glyph tile (Lucide icon per service: `zap` for Lambda, `database` for DynamoDB, `send` for SNS, etc.).
- Eyebrow `{Group} · {Service}`.
- **H1:** 42px / 600, `{Service} is on the roadmap.`
- One paragraph pitch.
- **Status tags row:** `[● Not yet available]` (warn) + `{count} votes` + `{Group}`.
- **Vote module** — elevated card with [64px count tile: big tabular `412` + `VOTES` label] + meta `Help {Service} jump the queue` + sub explanation + right-aligned **Vote** primary (becomes `Voted · thanks!` subtle after voting).
- **"What it'll look like" preview** — h3 with peach `preview` pill, then a mono code block: `# When {Service} lands, your existing code works as-is.` followed by `$ aws --endpoint-url http://localhost:4566 \` + the service-specific CLI command. Copy button in the top-right.

### Right column

1. **Implementation progress card** — uppercase eyebrow, 8px peach gradient progress bar with soft halo on the leading edge, `Best estimate {N}%` label below, then a 5-step ribbon: Spec / Mock / Implement / Tests / Ship. Each step is a dot+label; done = mint dot, active = peach dot with 3px halo, future = neutral. Below an `<hr/>`: rows for Tracking issue, Reference (`AWS {Service}` in mono), Ships in (`v0.2{N}.x`).
2. **"Also in {Group}"** card — peer list, sorted by vote count. Each row: bolt icon + name + ghost count pill.
3. **"Want it sooner?"** peach-soft card — h3 in peach-text, encouragement paragraph, `Open contributor guide` default button.

### Vote persistence

Single shared `VoteStore` keyed on service ID, persisted to `localStorage`. Sidebar count, stub count, and the hero CTA are all bound to the same store. **Once voted, the user cannot un-vote** (graceful no-op) — and the button reads `Voted · thanks!`.

---

## Cross-cutting patterns

### Command palette (⌘K)

Triggered by `⌘K` / `Ctrl+K` from anywhere, or by clicking the topbar trigger. **Use shadcn's `Command` component.**

- 580px max width, slides down from `9vh`.
- Search input at top (16px placeholder `Search resources, services, actions…`, ESC kbd right).
- **Three sections** in this fixed order, all flat-indexed for keyboard nav:
  1. **Recent** — last 10 buckets/queues with relative timestamps.
  2. **Actions** — Create bucket / Create queue / Send message / Get SDK snippet / Reset all data / Download Docker compose.
  3. **Services** — all 45 SQS-style nav targets. Coming-soon items still appear — selecting them navigates to the stub.
- ↑↓ + ↵ keyboard nav. Active row gets peach-soft background.
- Empty state: `No results for "{q}"` with sub hint.
- Footer row: `↑↓ navigate · ↵ open · ESC close` and a peach-coloured `Powered by Floci local` strap.

### Get SDK snippet dialog

Triggered from any resource detail action ("SDK snippet" buttons), the dashboard endpoint card, and the command palette.

- 680px max width. Header: peach-soft 34×34 terminal icon tile + `SDK snippet · S3 bucket` (or `SQS queue`, or just `SDK snippet`) + sub.
- Resource pills row (for non-endpoint scopes): `Bucket {name}` + `Endpoint {url}` + `Region {region}` — each pill has a Geist label on the left and mono value on the right, separated by a vertical hairline.
- **Tabs:** `boto3 .py` / `AWS SDK v3 .ts` / `AWS SDK v2 .java` / `AWS CLI .sh`. Lang-tag is a smaller mono chip.
- **Code block** with `Copy` button top-right. Syntax-highlighted via simple tokenizer (keyword, string, comment, number, function tokens). Real (not lorem) code, pre-populated with the actual resource + endpoint.
- Footer: `Credentials are placeholders — Floci accepts any string.` info-iconned + `Open docs ↗` link right.

### Toasts (Sonner)

- Anchored to **top-center** (not bottom-right) per brief.
- Slide down from `-12px` + opacity 0 over 260ms.
- Min width 280px, max 420px. Surface elevated, border, popover shadow.
- Three tones: ok (mint check), err (red alert), info (blue info).
- Default duration 3.2s.
- Title 13/600 + optional body 12.5 muted.

### Tweaks panel (designer-side only — strip from production)

The HTML prototype ships a Tweaks panel (bottom-right) wired through a `useTweaks(defaults)` hook and `__edit_mode_set_keys` postMessage. **This panel and its postMessage protocol are designer tooling — do not include them in production.** They exist so we can lock the brand interactively. The values it controls (`theme`, `density`, `palette`, `fontScale`, etc.) should land as initial Tailwind config / system defaults, not as runtime user controls.

---

## State management

Keep React state local where possible; lift only what's truly shared.

- **Theme** — persist in `localStorage` under `floci.theme`. Apply via `data-theme="light|dark"` on `<html>`. Sync to `prefers-color-scheme` on first run.
- **Endpoint URL** — local state on a settings/connection context, default `http://localhost:4566`, persisted.
- **Connection ping** — `useQuery` (or SWR) hitting Floci's `/_floci/health` every 2s; show last ms and `lastCheck` timestamp.
- **Bucket/queue/object lists** — `useQuery` per route; depth-poll every 5s for SQS list, every 2s for queue detail.
- **Votes** — single global store keyed on service ID, persisted to `localStorage` under `floci.votes.v1` as `{ voted: { [id]: true } }`. Counts are seed + voted. Subscribe pattern for cross-component updates.
- **Command palette open** — top-level boolean. `⌘K` global keybinding.
- **Object detail panel** — local to the bucket-detail page; reset when route prefix/bucket changes.
- **Toasts** — global queue (Sonner already handles this).

---

## Interactions & micro-detail (don't lose these)

- **Connection-status pill:** hover reveals popover **and** swaps `{ms} ms` for `24 ms · 40 MB · free forever`. This is the screenshot moment — make sure it ships pixel-perfect.
- **Endpoint click-to-edit:** inline, peach border focus ring, Enter commits, Esc reverts, blur commits, toast confirms.
- **SQS depth pulse:** 1.8s soft mint flash on every 5s tick, with directional arrow (▲/▼).
- **SQS visibility bar:** ticks down once per second; the gradient runs mint → amber as it drains.
- **Vote button:** disabled (no-op) after voting; copy switches to `Voted · thanks!`. Toast on first vote.
- **Drag-drop overlay:** uses a `dragCounter` ref because `dragenter`/`dragleave` fire on every child element; only hide when counter drops to 0.
- **Object panel reset:** when navigating into a new prefix, both the open object selection and any open presign dialog should close.
- **Page rise:** every routed page does a 250ms opacity+4px rise on first mount.
- **Keyboard:** `/` from anywhere focuses the sidebar filter. `⌘K` toggles palette. `Esc` closes any dialog/sheet.
- **Recent activity feed:** static for the prototype; in prod, wire to `/_floci/activity?limit=10` with a 2s SWR poll.

---

## Density modes

`data-density` on `<html>` swaps `--row-h` and `--row-pad-x`:
- `tighter` — 36px / 12px pad.
- `tight` — **44px / 14px pad (default)**.
- `comfy` — 52px / 16px pad.

Default to **tight**. Surface in Settings (user-controlled), not Tweaks.

---

## Assets

- **Fonts:** Geist + JetBrains Mono via Google Fonts. Self-host in production using `next/font/google`.
- **Icons:** Lucide React. The HTML uses inlined Lucide-style paths; map each `Icon name="..."` in `components.jsx` to its Lucide React equivalent. Notable: `Package` (bucket — **explicitly not `Trash`** to avoid user confusion), `List` (queue), `Command` for ⌘K, `HardDrive`/`Database` for storage groups, `Zap`/`Bolt` for Lambda, etc.
- **No imagery.** This is a dev tool — restrained mascot use, no marketing illustrations.

---

## Files in this bundle

The bundled prototype is a multi-file React-via-Babel HTML app. Read in this order to understand the system:

| File                  | Purpose |
|-----------------------|---------|
| `tokens.css`          | All CSS custom properties (light + dark + density). Lift directly into Tailwind config / `globals.css`. |
| `Floci UI.html`       | Entry; pins React/Babel CDN versions and loads each JSX file in order. |
| `components.jsx`      | Icon set (inlined Lucide paths), Button, Badge, StatusDot, Tooltip, Dialog, Toast host. |
| `shell.jsx`           | `SERVICE_GROUPS` catalogue, Sidebar, Topbar, ConnectionStatus, CommandPalette. |
| `pages.jsx`           | Dashboard, S3 bucket list, EmptyBuckets, CreateBucketDialog. |
| `pages-r2.jsx`        | SQS queue list, SQS queue detail, sample queues + messages. |
| `pages-r2-s3.jsx`     | S3 bucket detail, ObjectDetailPanel slide-out, PresignDialog, ErrorExplainer. |
| `pages-r3.jsx`        | EmptyState (reusable), ComingSoonService, VoteStore, SERVICE_CLI per-service command examples. |
| `sdk-dialog.jsx`      | SDK snippet tabbed dialog + naive syntax highlighter. |
| `app.jsx`             | Routing, theme/density wiring, Tweaks panel composition. |
| `tweaks-panel.jsx`    | **Designer tooling — strip from production.** |

### How to read each prototype file

- The HTML is the assembly point — open `Floci UI.html` in a browser.
- Each `.jsx` file is a Babel script with its own scope; cross-file sharing goes via `window` (look for `Object.assign(window, { ... })` at the bottom of every file).
- CSS lives in two places: `tokens.css` (the system) and inline `<style>{__SECTION_CSS}</style>` template literals inside each component (component-local rules). When porting, move the inline CSS into Tailwind utility classes or component-level CSS modules.

---

## Implementation order suggestion

1. **Tokens** — port `tokens.css` to `globals.css` + `tailwind.config.ts`. Verify both themes render.
2. **Shell** — `<AppShell>` with `<Sidebar>` + `<TopBar>`. Get the connection-status pill perfect (it's the brand moment).
3. **Dashboard** — easiest screen; tests the design system across heros / tiles / cards / activity rows.
4. **S3 bucket list** — first table screen; defines the table density + row-action pattern reused everywhere.
5. **S3 bucket detail + object panel** — the most complex single screen.
6. **SQS list + detail** — the live-data screens. Get the depth pulse + visibility bar right.
7. **Coming-soon stub** — should mostly be data-driven from `SERVICE_GROUPS` + `SERVICE_CLI`.
8. **Cross-cutting** — Command palette, SDK snippet dialog, presigned URL dialog, error-as-explainer banner, toast host.

---

## Things to **not** do

- Don't use real AWS-branded service icons (legal + brand mismatch).
- Don't use Inter, Roboto, or Amazon Ember.
- Don't drift to zinc/slate/cool neutrals — the warmth is the brand. Background tone is **warm cream**, dark is **midnight navy**.
- Don't use the peach for status. **Status colors are cool (mint/amber/red/blue-info).** The peach is brand-only.
- Don't oversell with gradients elsewhere — the hero, the empty state, the coming-soon stub, and the connection-status popover are the only places gradients live.
- Don't add 'data slop' — every stat on the dashboard exists for a reason. Don't pad.
- Don't include the Tweaks panel or its `postMessage` protocol in production.
