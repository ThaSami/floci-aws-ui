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

Anything not on this list gets flagged in the PR before npm install.

---

## File map (where things live)

```
app/
  layout.tsx                  root shell — ThemeProvider > EndpointProvider > QueryProvider > AppShell
  page.tsx                    dashboard
  s3/page.tsx                 S3 surface (placeholder until Phase 3)
  sqs/page.tsx                SQS surface (placeholder until Phase 4)
  services/[slug]/page.tsx    coming-soon catch-all — generateStaticParams over lib/services.ts
  error.tsx                   root error boundary, surfaces mapError() output
components/
  shell/                      AppShell, Sidebar, TopBar, Breadcrumb, ConnectionStatus, CommandPalette, ThemeToggle, ServiceIcon
  common/                     EmptyState, ComingSoonService
  dashboard/                  Sparkline
  ui/                         shadcn primitives (don't edit; re-add via shadcn add)
  endpoint-provider.tsx       endpoint/region context + localStorage persistence
  query-provider.tsx          TanStack Query client with floci-aware retry defaults
  theme-provider.tsx          next-themes wrapper (class-based, defaults to system)
lib/
  services.ts                 canonical 40-service metadata (slug, name, group, description, cliExample, active)
  aws/clients.ts              useS3Client / useSqsClient — memoized AWS SDK clients
  floci/
    config.ts                 endpoint/region defaults, localStorage keys, proxy + health paths, AWS regions
    health.ts                 axios probe of /_localstack/health with latency measurement
    rewriteUrl.ts             pure host-swap for FLOCI_HOSTNAME-embedded URLs (Phase 5 unit-test target)
  hooks/
    use-connection-status.ts  TanStack Query 5s poll of /_floci/health
    use-votes.ts              localStorage-backed shared vote store with pub-sub
  errors.ts                   mapError() + toastError() — Floci-quirk-aware error mapping
design_handoff_floci_ui/      locked design reference — read its README.md first
scripts/                      one-off scripts (e.g. smoke tests)
```

---

## Working agreement

1. **Phase gates are hard.** After each phase, stop and show what was built
   before moving on. No running ahead.
2. **Conventional commits.** `feat: …`, `fix: …`, `chore: …`, scoped where it
   helps (`feat(s3): …`). Semantic-release-ready.
3. **Floci ≠ AWS.** Any Floci-vs-AWS divergence gets a row in
   `FLOCI_QUIRKS.md` (created in Phase 6) — don't paper over it silently.
4. **Out-of-scope ideas → `IDEAS.md`** (created in Phase 6), not code.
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
['sqs', 'queues']
['sqs', 'queue-attrs', queueUrl]
['sqs', 'peek', queueUrl]
```

Tab-blur **doesn't** refetch (`refetchOnWindowFocus: false`). SQS depth
queries set `refetchInterval: 5000`; everything else stays event-driven.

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
