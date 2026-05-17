@AGENTS.md

# Floci UI — house rules

This file is the operating manual. Read it before touching the codebase. The
locked stack and runtime are set; the design system is locked. Deviations
require flagging.

---

## Stack

- **Next.js 16.2.6** (App Router) configured for static export
  (`output: 'export'` in production). Dev uses `next dev` + Turbopack.
- **React 19.2.4**. Interactive components start with `"use client"`. Server
  components are fine where they read no request data.
- **TypeScript 5**, `strict: true`. Path alias `@/*`.
- **Node ≥ 20.9** (we run **20.20.2** via `nvm`). The repo's `engines` field
  enforces this. When opening a shell, source nvm first:
  ```
  export NVM_DIR="$HOME/.nvm" && . "$NVM_DIR/nvm.sh"
  ```
- **Tailwind CSS 4**. Tokens flow from `app/globals.css`.
- **shadcn/ui** on **`@base-ui/react`** (not Radix). The composition pattern
  changed — see "Library gotchas" below.
- **TanStack Query 5** for all server state.
- **AWS SDK v3** (`@aws-sdk/client-s3`, `@aws-sdk/client-sqs`,
  `@aws-sdk/lib-storage`, `@aws-sdk/s3-request-presigner`). Axios is the
  non-AWS HTTP client (Floci health, GitHub stars, etc.).
- **Sonner** for toasts. **Zod** for parsing/validation. **Lucide React 1.x**
  for icons.
- **Vitest 4** + **happy-dom 20** + **@vitest/coverage-v8** for the
  pure-function test suite. `npm test`, `npm run test:watch`,
  `npm run test:coverage`. Tests live in `tests/` and import via the
  `@/` alias (mirrored in `vitest.config.ts`).

Anything not on this list gets flagged in the PR before npm install.

---

## File map (where things live)

```
app/
  layout.tsx                  root shell — ThemeProvider > EndpointProvider > QueryProvider > AppShell
                              also pulls in /_floci/config.js (runtime endpoint injection)
  page.tsx                    dashboard
  s3/page.tsx                 list/detail branches on ?bucket=; ?action=create | snippet
  sqs/page.tsx                list/detail branches on ?queue=; ?action=create | snippet
  vpc/page.tsx                list/detail branches on ?vpc=; ?action=create | snippet
  security-groups/page.tsx    list/detail branches on ?sg=; ?action=create | snippet
  services/[slug]/page.tsx    coming-soon catch-all — generateStaticParams over lib/services.ts
  error.tsx                   root error boundary, surfaces mapError() output
components/
  shell/                      AppShell, Sidebar, TopBar (with themed region picker),
                              Breadcrumb, ConnectionStatus, CommandPalette (real recents),
                              ThemeToggle, ServiceIcon
  common/                     EmptyState, ComingSoonService, SdkSnippetDialog
  dashboard/                  Sparkline
  ui/                         shadcn primitives (don't edit; re-add via shadcn add)
  s3/                         BucketTable, BucketDetail, CreateBucketDialog, DeleteBucketDialog,
                              BucketStatsStrip, ObjectTable, ObjectDetailSheet, ObjectPreview,
                              PathBreadcrumb, UploadZone, UploadProgress, PresignedUrlDialog
  sqs/                        QueueTable, QueueDetail, CreateQueueDialog, DeleteQueueDialog,
                              PurgeQueueDialog, SendMessageForm, ReceivePanel, MessageCard,
                              QueueAttributes, RedriveDialog
  vpc/                        VpcTable, VpcDetail, CreateVpcDialog, DeleteVpcDialog,
                              CreateSubnetDialog, DeleteSubnetDialog (subnets table
                              inside VpcDetail is interactive: "Create subnet" top-right,
                              per-row delete on hover)
  security-groups/            SgTable, SgDetail, SgRuleTable, AddRuleDialog,
                              CreateSgDialog, DeleteSgDialog, UsedByPanel
                              (rules render with .fci-proto pill + api-only badge —
                              Floci stores rules but does not enforce them)
  endpoint-provider.tsx       endpoint/region context + localStorage persistence +
                              window.__FLOCI_CONFIG__ runtime injection fallback
  query-provider.tsx          TanStack Query client with floci-aware retry defaults
  theme-provider.tsx          next-themes wrapper (class-based, defaults to system)
lib/
  services.ts                 canonical 40-service metadata (slug, name, group, description, cliExample, active)
  snippets/
    types.ts                  Language / SnippetContext / SnippetTopic shapes
                              (context includes vpcId / sgId / sgName / cidr for EC2 topics)
    registry.ts               eleven topics × four languages (boto3, JS v3, Java v2, CLI):
                              S3 (3), SQS (3), EC2 (vpc-list, vpc-create, subnet-create,
                              sg-list, sg-authorize-ingress)
  aws/clients.ts              useS3Client / useSqsClient (proxy-bound) +
                              useS3PresignClient (displayEndpoint-bound for paste-ready URLs)
  aws/ec2.ts                  useEc2Client — proxy-bound EC2 client. Import only from
                              EC2-route hooks so the @aws-sdk/client-ec2 chunk stays
                              off the global first-load.
  floci/
    config.ts                 endpoint/region defaults, localStorage keys, proxy + health paths, AWS regions
    health.ts                 axios probe of /_localstack/health with latency measurement
    rewriteUrl.ts             pure host-swap for FLOCI_HOSTNAME-embedded URLs (unit-tested)
    cidr.ts                   IPv4 CIDR helpers (parseIpv4Cidr, cidrContains, cidrsOverlap,
                              validateSubnetCidr) — pure, unit-tested in tests/cidr.test.ts
  hooks/
    use-connection-status.ts  TanStack Query 5s poll of /_floci/health
    use-votes.ts              localStorage-backed shared vote store with pub-sub
    use-buckets.ts            ListBuckets + per-bucket region resolution
    use-bucket-stats.ts       object count + total size for a bucket
    use-objects.ts            ListObjectsV2 paginator with prefix navigation
    use-object-detail.ts      HeadObject metadata for the detail sheet
    use-uploads.ts            multipart upload queue (lib-storage) with per-item progress
    use-presigned-url.ts      memoized presign generator (keyed on the client)
    use-queues.ts             ListQueues + parallel GetQueueAttributes(All), DLQ inversion
    use-messages.ts           send / receive (peek + reserve) / delete /
                              changeVisibility / StartMessageMoveTask
    use-vpcs.ts               DescribeVpcs + per-VPC subnet count, CreateVpc /
                              DeleteVpc / CreateDefaultVpc mutations
    use-vpc-detail.ts         DescribeVpcs + DescribeSubnets filtered by vpc-id;
                              useAvailabilityZones (DescribeAvailabilityZones, cached 5 min);
                              useCreateSubnet (with optional ModifySubnetAttribute for
                              MapPublicIpOnLaunch); useDeleteSubnet
    use-security-groups.ts    DescribeSecurityGroups list + Create / Delete mutations
    use-security-group-detail.ts  by-id detail + flattened SgRule[] (one row per
                              IpRanges / Ipv6Ranges / UserIdGroupPairs / PrefixListIds
                              entry); formatPortRange / formatProtocol helpers
    use-sg-rules.ts           AuthorizeSecurityGroup{Ingress,Egress} +
                              RevokeSecurityGroup{Ingress,Egress} mutations. permissionForRule()
                              builds a single-source IpPermission so Revoke* removes
                              exactly one rule out of a wider permission window.
    use-used-by-instances.ts  DescribeInstances filtered by instance.group-id.
                              retry:false; failure → empty list (no toast — "no
                              data to show" rule per the SG plan).
    use-recents.ts            shared recents store (pub-sub) for the command palette.
                              ResourceKind = "bucket" | "queue" | "vpc" | "sg".
  errors.ts                   mapError() + toastError() — Floci-quirk-aware error mapping
                              (S3/SQS + EC2: InvalidVpcID.NotFound, InvalidGroup.*,
                              InvalidPermission.*, DependencyViolation)
tests/                        pure-function suite (npm test)
  rewriteUrl.test.ts          host-swap including https + port-drop edge cases
  snippets.test.ts            registry shape + endpoint/region propagation + FIFO branching
  services.test.ts            metadata table integrity (unique slugs, valid groups, CLI shape)
  cidr.test.ts                IPv4 CIDR parsing, containment, overlap + subnet CIDR
                              validation against parent VPC + existing subnets
docker/                       Dockerfile + nginx.conf.template + entrypoint.sh
docker-compose.yml            Floci + Floci UI stack
.dockerignore                 trims tests / design-handoff / .next / node_modules
vitest.config.ts              happy-dom env, @/ alias, coverage via v8
design_handoff_floci_ui/      locked design reference — read its README.md first
scripts/                      seed-buckets.mjs / seed-objects.mjs / seed-queues.mjs /
                              seed-networking.mjs + smoke-multipart-s3.mjs
                              (seed.sh wraps them, probes /_localstack/health first;
                              networking seed creates the default VPC + 1 custom VPC
                              and 4 SGs with realistic rule sets — does NOT seed EC2
                              instances; that's the EC2 branch's surface)
FLOCI_QUIRKS.md               Floci-vs-AWS divergence log (live — add a row when you find one)
IDEAS.md                      out-of-scope ideas table
```

---

## Working agreement

1. **Phase gates are hard.** After each phase, stop and show what was built
   before moving on. No running ahead.
2. **Conventional commits.** `feat: …`, `fix: …`, `chore: …`, scoped where it
   helps (`feat(s3): …`). Semantic-release-ready.
3. **Floci ≠ AWS.** Any Floci-vs-AWS divergence gets a row in
   `FLOCI_QUIRKS.md` — don't paper over it silently. Six divergences are
   already documented; new ones land next to them.
4. **Out-of-scope ideas → `IDEAS.md`**, not code.
5. **shadcn primitives first.** Build the smallest custom layer on top before
   reaching for a new dependency.
6. **Flag every new dep.** That includes sub-packages of locked SDKs.
7. **Design deviations get flagged.** File paths, screenshots, one-sentence
   "why" in the PR. Tasteful tightening (a few pixels) is fine; new colors /
   fonts / motion grammar are not.

---

## Design system

Locked source of truth: `design_handoff_floci_ui/README.md`. The implementation
lives in two places:

- **`app/globals.css`** holds every design token as CSS custom properties
  under `:root` (light, default) and `.dark` (dark, applied by `next-themes`
  with `attribute="class"`). Tokens are mirrored into shadcn's expected names
  via the `@theme inline { ... }` block in the same file.
- **`@layer components`** in the same file holds brand-specific shapes that
  don't map cleanly to shadcn primitives: `.fci-logo`, `.fci-dot`,
  `.fci-hero-bg`, `.fci-empty-bg`, `.fci-cs-hero-bg`, `.fci-glyph`,
  `.fci-kbd`, `.fci-method`. **Reach for these before reinventing** the
  gradient / glyph / dot in component code.

### Palette rules

- Light = **warm cream**, dark = **midnight navy**. Never drift to cool greys
  or pure black.
- **Peach accent (`--accent`) is brand-only.** Logo, primary CTAs, hero
  gradients, active sidebar item, brand-brag strap. **Never** to indicate
  state.
- Status hues are cool: `--ok` mint, `--warn` amber, `--err` red, `--info`
  blue — tuned far from the accent.

### Typography

- UI: **Geist** (`var(--font-sans)`) at 13.5/1.45 with
  `font-feature-settings: "cv11", "ss01", "ss03"`.
- Code / ARNs / URLs / mono numerics: **JetBrains Mono** (`var(--font-mono)`)
  with arrow ligatures off (`"liga" 0`).

### Density

Default row height **44 px** (`--row-h`), padded **14 px** (`--row-pad-x`).
Compact `tighter` (36 px) and `comfy` (52 px) variants exist as
`[data-density="…"]` on `<html>`.

---

## Patterns to reuse

### Routing

- File-based dynamic routes for **unbounded** resources are out (`output:
  'export'` requires `generateStaticParams` over a known finite set). Resource
  selection rides in the query string:
  - `/s3?bucket=foo&prefix=bar/baz/`
  - `/sqs?queue=order-events.fifo`
- The catch-all `/services/[slug]` *does* use `generateStaticParams`, because
  the slug list is finite (driven by `lib/services.ts`).
- Use `useSearchParams()` / `router.replace()` to round-trip query state.

### AWS calls

- `useS3Client()` and `useSqsClient()` (in `lib/aws/clients.ts`) return
  memoized clients bound to the current endpoint + region. They always target
  the same-origin proxy at `/_floci/aws` (dev: Next.js rewrites; prod: bundled
  nginx). Never instantiate clients yourself.
- Default credentials are dummy strings (`accessKeyId: "test"`,
  `secretAccessKey: "test"`) — Floci ignores them unless
  `FLOCI_AUTH_VALIDATE_SIGNATURES=true`.
- S3 uses `forcePathStyle: true` (Floci can't do virtual-host style).

### TanStack Query keys

```
['floci', 'health']
['s3', 'buckets']
['s3', 'bucket-region', bucket]
['s3', 'objects', bucket, prefix]
['s3', 'object-head', bucket, key]
['s3', 'stats', bucket]
['sqs', 'queues']
```

SQS message ops (send / receive / delete / changeVisibility /
StartMessageMoveTask) are mutations, not queries — they invalidate
`['sqs', 'queues']` on success so the depth tickers update.

Tab-blur **doesn't** refetch (`refetchOnWindowFocus: false`). The single
queue-list query sets `refetchInterval: 5000` when auto-refresh is on;
everything else stays event-driven.

### URLs returned by Floci

Floci embeds `FLOCI_BASE_URL` / `FLOCI_HOSTNAME` into returned fields like SQS
`QueueUrl` and S3 presigned URLs. In multi-container Compose with
`FLOCI_HOSTNAME=floci`, those URLs say `http://floci:4566/…` — the browser
can't resolve `floci`. **Always pass returned URLs through
`rewriteFlociUrl(url, displayEndpoint)`** from `lib/floci/rewriteUrl.ts`
before using or displaying them.

### Errors

- Catch in queries / mutations and call `toastError(err)` from `lib/errors.ts`
  — it maps CORS / `ECONNREFUSED` / `AccessDenied` / `NoSuchBucket` /
  `QueueDoesNotExist` (and more) to user-friendly titles + Floci-specific
  hints.
- `app/error.tsx` is the root error boundary; it renders the same mapping in
  full-page form.

### Services metadata

`lib/services.ts` is the single source of truth for which services exist,
which are active, what group they belong in, and what their canonical
`aws --endpoint-url …` example looks like. Add new entries here; the sidebar,
catch-all coming-soon page, and command palette pick them up automatically.

### Endpoint state

`useEndpoint()` returns `{ displayEndpoint, httpTarget, region, … }`.
**`displayEndpoint`** is what the user sees and what gets copy-pasted into
SDK snippets. **`httpTarget`** is always the same-origin proxy in v0.1 —
that's what the SDK actually targets.

Default resolution order on mount:

1. `localStorage` (user-saved overrides)
2. `window.__FLOCI_CONFIG__` (injected by the bundled nginx via
   `/_floci/config.js` — operator sets `FLOCI_DISPLAY_URL` /
   `FLOCI_DEFAULT_REGION` at container start)
3. Built-in defaults (`DEFAULT_ENDPOINT`, `DEFAULT_REGION` from `lib/floci/config.ts`)

`app/layout.tsx` includes `<script src="/_floci/config.js" async />` in
`<head>`. Static hosts that don't serve the file 404 silently — the SPA
just falls through to step 3.

### SDK snippet dialog

When adding a button that should show user-facing SDK code, reach for
`SdkSnippetDialog` from `components/common/sdk-snippet-dialog.tsx`:

```tsx
const [snippetOpen, setSnippetOpen] = useState(false);
…
<SdkSnippetDialog
  open={snippetOpen}
  onOpenChange={setSnippetOpen}
  topicIds={["s3-list-objects", "s3-put-object"]}
  defaultTopicId="s3-list-objects"
  context={{ endpoint: displayEndpoint, region, bucket, prefix }}
/>
```

Add new topics to `lib/snippets/registry.ts` — every topic must render
all four languages (boto3 / js-v3 / java-v2 / cli). The `snippets.test.ts`
suite enforces that.

### Recents (command palette)

`pushRecent(kind, name, secondary?)` from `lib/hooks/use-recents.ts`. Call
on mount of any resource-detail surface (already wired for bucket-detail
and queue-detail). The palette reads via `useRecents()` and renders the
most recent 6 with `relTime` labels.

---

## Library gotchas

### shadcn ≠ shadcn-radix

shadcn migrated from Radix to **`@base-ui/react`** in the version we're on.
The composition pattern is different:

- `asChild` is **gone**. Use `render={<MyEl />}` to swap the rendered element:
  ```
  <SidebarMenuButton render={<Link href={…} />}>label</SidebarMenuButton>
  ```
- `TooltipProvider` takes `delay` (not `delayDuration`).
- `TooltipTrigger render={…}` is the equivalent of Radix's
  `<TooltipTrigger asChild>`.

### Lucide 1.x

Lucide React 1.x dropped most brand icons. Notable:
- **No `Github` export.** Use `Star` for "Star on GitHub" CTAs, or
  `ExternalLink` paired with text for repo links. Inline an SVG mark only
  when the brand-true logo is essential.

### Next.js 16 docs

`AGENTS.md` (root) warns Next.js 16 has breaking changes vs older training
data. The authoritative docs ship inside `node_modules/next/dist/docs/` —
read those before invoking an unfamiliar API.

### Turbopack persistent cache

If `next dev` ever logs SST cache errors after rapid Fast-Refresh churn,
`rm -rf .next node_modules/.cache` and restart. Doesn't indicate broken code.

---

## Smoke tests

Run-before-building checks live in `scripts/`. Anything that pokes Floci
needs Floci running locally — typically:
```
docker run --rm -p 4566:4566 floci/floci:latest
```

| Script | Purpose |
|---|---|
| `npm run smoke:multipart` | Phase 3a — verify `@aws-sdk/lib-storage` multipart upload completes against Floci before any upload UI gets built. Anything broken goes to `FLOCI_QUIRKS.md`. |
| `npm run seed:buckets` | Seed 6 buckets across mixed regions. |
| `npm run seed:objects` | Seed ~70 objects across the seeded buckets — mix of types, sizes, depths. |
| `npm run seed:queues` | Seed 7 queues including a Standard+FIFO pair with redrive policy and one queue with a 60-message backlog (to exercise the depth flash). |

---

## Tests

`npm test` runs vitest against `tests/**/*.test.ts`. The suite is
deliberately pure-function — happy-dom is configured for components that
might land later, but the locked agreement is "test what's hardest to
verify by eye." Three current files:

- `tests/rewriteUrl.test.ts` — host-swap including scheme upgrades and
  port-drop edge cases. One real bug was caught here (port preservation
  on `URL.host` setter) and lives on as a regression test.
- `tests/snippets.test.ts` — registry shape, endpoint/region propagation
  through every topic × language combination, FIFO branching.
- `tests/services.test.ts` — metadata table integrity (unique slugs,
  valid groups, kebab-case, CLI shape).

Adding a topic to `lib/snippets/registry.ts` automatically gets coverage
from the propagation test — only add a topic-specific test when the
topic does something unusual (e.g. conditional FIFO fields).

`vitest.config.ts` pins:

- `environment: "happy-dom"` (jsdom is heavier; we don't need its
  precision yet)
- `@/` alias mirrored from `tsconfig.json`
- v8 coverage scoped to `lib/**` (excluding `lib/hooks/` since
  those need a React render context that vitest's pure-function
  setup doesn't carry)

`tsconfig.json` pins `types: ["node"]` so vitest's transitive `@types/*`
(chai, deep-eql, whatwg-mimetype, ws) don't bleed into the program. If
you need types from a new auto-discovered package, add it to that array
explicitly.

---

## Distribution

`docker-compose.yml` ships the two-service stack: Floci + this UI.
`docker compose up` puts the UI at `http://localhost:8080`. The image
itself comes from `docker/Dockerfile`:

- Stage 1: `node:20-alpine` builder runs `next build` (static export).
- Stage 2: `nginx:1.27-alpine` runtime serves `out/` and proxies
  `/_floci/aws/*` → `${FLOCI_ENDPOINT}/*`. `client_max_body_size 5G` and
  `proxy_request_buffering off` so multipart S3 PUTs stream cleanly.
- `docker/entrypoint.sh` runs envsubst on the nginx template and writes
  `/_floci/config.js` with `window.__FLOCI_CONFIG__`.

Three env vars are the API surface (defaults in `docker/Dockerfile`):

| Variable | What it sets |
|---|---|
| `FLOCI_ENDPOINT` | Internal address nginx proxies to (compose: `http://floci:4566`). |
| `FLOCI_DISPLAY_URL` | What the UI shows in the top bar + SDK snippets. Should be reachable from the user's machine. |
| `FLOCI_DEFAULT_REGION` | Initial `region` for the SDK clients. |

Local image build:
```
docker build -t floci-ui:local -f docker/Dockerfile .
```

---

## Next on the networking surface

S3, SQS, VPC, and Security Groups are shipped. The next networking work
splits into three threads, all of which read the same `useEc2Client()` and
all of which need to keep the EC2 SDK chunk off the global first-load
(import only from `app/<route>/` or `components/<route>/`, never from
shell components).

### 1. EC2 link-through (when the EC2 branch merges)

A parallel branch is building EC2 instance management. When it lands,
several already-shipped surfaces gain a working link:

- **SG detail → "Used by N instances"** ([`components/security-groups/used-by-panel.tsx`](./components/security-groups/used-by-panel.tsx)).
  Today the instance IDs render as mono text; swap the `<span>` for a
  `<Link href="/ec2?instance=${id}">`. The hook
  [`use-used-by-instances.ts`](./lib/hooks/use-used-by-instances.ts) already
  returns the data — no API change needed.
- **VPC detail subnet rows** ([`components/vpc/vpc-detail.tsx`](./components/vpc/vpc-detail.tsx))
  could grow a "Instances" column reading from `DescribeInstances` filtered
  by `subnet-id`. Defer until you know the EC2 page's URL shape.
- **Recents (`lib/hooks/use-recents.ts`)** needs a fourth `ResourceKind`
  variant: `"instance"`. The CommandPalette icon mapping in
  [`components/shell/command-palette.tsx`](./components/shell/command-palette.tsx)
  picks it up automatically — extend `recentMeta()` with a `Server` icon
  and "EC2 instance" label.
- **Add Rule dialog → SG-as-source picker** ([`components/security-groups/add-rule-dialog.tsx`](./components/security-groups/add-rule-dialog.tsx))
  could show "(used by N instances)" next to each group in the dropdown.
  Nice-to-have; not urgent.
- **`scripts/seed-networking.mjs`** does **not** seed instances — the EC2
  branch owns that surface. When both branches merge, the seed orchestration
  needs ordering: VPC + subnets + SGs first, then instances reference them.

The EC2 branch already pulls `@aws-sdk/client-ec2`; this branch added it
in Phase 1 of the VPC + SG feature. Don't double-add.

### 2. Internet Gateways (v0.3)

Floci API surface: `CreateInternetGateway`, `DescribeInternetGateways`,
`DeleteInternetGateway`, `AttachInternetGateway`, `DetachInternetGateway`.
Like VPCs, this is API-only — Floci doesn't egress traffic via a real
NAT box.

**Shape to mirror:**
- New section inside `vpc-detail.tsx` between Subnets and Tags: "Internet
  gateways" — table of attached IGWs (state, attachment status). One IGW
  per VPC is the AWS convention; show a "Create internet gateway" button
  when the VPC has none.
- `lib/hooks/use-internet-gateways.ts` — `DescribeInternetGateways` filtered
  by `attachment.vpc-id`; `useCreateInternetGateway` (creates + attaches in
  one call); `useDeleteInternetGateway` (detaches first if attached).
- `components/vpc/create-igw-dialog.tsx` is a single-button confirm — no
  fields beyond an optional Name tag.
- New snippet topic `igw-create` (matches the existing pattern).
- FLOCI_QUIRKS row: "IGWs are API metadata — no actual NAT or egress
  filtering happens" (sibling of the VPC quirk).

No new design tokens required. Reuse the existing destructive-confirm
pattern from `delete-vpc-dialog.tsx`.

### 3. Route tables (v0.3, the richer one)

Floci API surface: `CreateRouteTable`, `DescribeRouteTables`,
`DeleteRouteTable`, `AssociateRouteTable`, `DisassociateRouteTable`,
`CreateRoute`, `DeleteRoute`, `ReplaceRoute`.

**Shape:**
- Third section inside `vpc-detail.tsx` (after IGWs): "Route tables".
  Each VPC has a Main RT (implicit) plus any user-created RTs.
- `components/vpc/route-table-table.tsx` — list of RTs with: id, main flag,
  associated subnet count, route count.
- `components/vpc/route-table-detail.tsx` — full page (or sheet inside VPC
  detail) showing the routes table + associations table. Echoes the SG
  detail two-table pattern.
- **Routes table:** destination CIDR (mono), target (igw-…, nat-…, eni-…,
  pcx-…, `local`), state. Per-row delete; "Add route" button on the
  section header.
- **Associations table:** which subnets are explicitly bound to this RT.
  Subnets not listed fall through to the VPC's Main RT.
- `add-route-dialog.tsx` is the centerpiece: destination CIDR (validated),
  target type radio tabs (Internet gateway / NAT gateway / Network
  interface / VPC peering / Virtual private gateway / Egress-only IGW),
  target id dropdown populated by `DescribeInternetGateways` /
  `DescribeNatGateways` / etc. depending on type. The pattern is the same
  as the SG `add-rule-dialog.tsx` source-type tabs.
- Hooks land in `lib/hooks/use-route-tables.ts` and
  `lib/hooks/use-route-table-detail.ts`.
- New snippet topics: `route-table-create`, `route-create`.
- FLOCI_QUIRKS row: "Route tables are API metadata — Docker bridge does
  not consult them; nothing changes routing based on these entries."

**Subnet ↔ RT association affordance** — likely lives on the subnet row
inside `vpc-detail.tsx`: a "Route table" cell showing the bound RT id
(or "Main") with a click-to-change dropdown. Wire after the RT detail
page exists so the dropdown has somewhere to go.

### Bundle weight watch

Each of these adds more EC2 SDK commands but no new packages. The current
EC2 chunk on `/vpc` is ~36 KB gz; expect IGW + RT to push that to ~50–60 KB
gz at most. If it crosses ~80 KB gz, consider splitting the EC2 surface
into per-route hooks (e.g. `app/route-tables/page.tsx`) so each
sub-feature carries its own slice. The bundle-isolation check from
Phase 1 of VPC + SG still holds — keep imports off the shell components.

### Order of operations (recommended)

1. **IGW first** — small surface, gives Route tables a target to point at.
2. **Route tables** — the meatier one. Lands inside `vpc-detail.tsx` first;
   if it grows beyond two tables, promote to its own route.
3. **EC2 link-through edits** — only after the EC2 branch merges. Each one
   is a one-file change.

The deferred "Subnet write ops" row from `IDEAS.md` has already shipped
(see `components/vpc/create-subnet-dialog.tsx`); the remaining v0.3
networking items are IGWs and route tables.
