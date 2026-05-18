# Floci UI — EC2 Activation Plan

> **Status: Phase 0 complete — not yet started.** This document is written so any
> developer can pick the work up cold. It supplements (does not replace) `CLAUDE.md`,
> `FLOCI_QUIRKS.md`, and `lib/services.ts`.
>
> **Goal:** turn EC2 from a "coming soon" placeholder into a working service in the
> Floci UI — list, launch, manage, and inspect EC2 instances (which Floci backs with
> real Docker containers) — at the same polish bar as the existing S3 and SQS screens.

---

## 0. Orientation — patterns this plan reuses

Floci UI is a static-exported Next.js 16 SPA that talks to **Floci**, a local AWS
emulator, through a same-origin proxy. EC2 must look and behave like a sibling of the
existing S3 and SQS screens. Before starting, read these existing patterns — the plan
below assumes them:

| Pattern | Where it lives | What to know |
|---|---|---|
| **Query-string routing** | `app/s3/page.tsx`, `app/sqs/page.tsx` | The app is statically exported (`output: 'export'`), which means file-based dynamic routes need `generateStaticParams` over a *finite* list. Resource IDs are unbounded, so the selected resource rides in the URL query string (`/s3?bucket=…`, `/sqs?queue=…`). One page component branches: no query param → list view; param present → detail view. `useSearchParams()` requires a `<Suspense>` boundary under static export. |
| **AWS client hooks** | `lib/aws/clients.ts` | `useS3Client()` / `useSqsClient()` return memoised SDK clients bound to the current endpoint. They target `httpTarget` (a same-origin proxy at `/_floci/aws`, set up by Next.js rewrites in dev and bundled nginx in prod), **not** Floci directly — this avoids CORS. Credentials are dummy strings (`test`/`test`); Floci ignores them by default. |
| **Endpoint context** | `components/endpoint-provider.tsx` | `useEndpoint()` returns `{ httpTarget, displayEndpoint, region }`. `httpTarget` is what the SDK actually calls; `displayEndpoint` is the user-facing URL shown in the UI and pasted into SDK snippets. |
| **Server state** | `lib/hooks/use-queues.ts` (+ `components/query-provider.tsx`) | All server state goes through **TanStack Query 5**. Query keys are arrays, e.g. `['sqs','queues']`. Lists are `useQuery`; writes are `useMutation` that invalidate the relevant list key on success. Tab-blur does not refetch. |
| **SDK-free shared store** | `lib/hooks/use-votes.ts`, `lib/hooks/use-recents.ts` | A plain in-module singleton + a pub-sub `subscribe()` set, optionally localStorage-backed. Lets unrelated components (e.g. the sidebar) share a value **without** importing the heavy code that produces it. EC2 uses this so the sidebar count badge does not pull in the EC2 SDK. |
| **Smoke-test scripts** | `scripts/smoke-multipart-s3.mjs` | A standalone Node script (`.mjs`) that exercises Floci directly to verify behaviour *before* UI is built. Phase 1 below adds an EC2 equivalent. |
| **Pure-function tests** | `tests/*.test.ts` (Vitest) | The test suite covers pure functions only (helpers, snippet templates). Run with `npm test`. |
| **Design system** | `app/globals.css`, `design_handoff_floci_ui/README.md` | Locked. Light = warm cream, dark = midnight navy, one peach accent (brand only, never status). Status colours are cool (mint/amber/red/blue). 44 px table rows. Reuse `@layer components` classes (`.fci-*`) and shadcn primitives before writing new shapes. |
| **Conventional commits** | — | Commit per meaningful unit, scoped: `feat(ec2): …`, `fix(ec2): …`. `semantic-release` generates the changelog from these — there is no hand-edited changelog file. |
| **Phase gates** | `CLAUDE.md` working agreement | After each phase below, **stop, show what was built, and wait for review** before continuing. No running ahead. |

---

## 1. Locked decisions

These six questions came up during planning and were resolved with the project owner.
They are settled — a new developer should treat them as given, not re-open them.

| Decision area | What was decided | Why / context |
|---|---|---|
| **How EC2 demo data gets seeded** | Add `scripts/seed-ec2.mjs`, call it from `scripts/seed.sh`, and add a `seed:ec2` script to `package.json`. | The repo already seeds demo data with one `.mjs` script per service (`seed-buckets`, `seed-objects`, `seed-queues`), wrapped by `scripts/seed.sh`. EC2 follows the same shape so first-time visitors see a populated UI. |
| **How Floci's EC2 behaviour was researched** | Floci's own docs were read (see §2); Phase 1 is a slim "confirm a few unknowns + measure bundle size" spike, not a deep reverse-engineering effort. | Floci's EC2 is documented at `github.com/floci-io/floci/tree/main/docs/services/ec2.md`. The docs answered most questions; only a few runtime details remain (see §7). |
| **Whether the instance-detail Tags tab is editable** | Editable — full create/delete of tags. | Floci's EC2 implements `CreateTags` / `DeleteTags` / `DescribeTags` (full CRUD), so there is no backend reason to ship a read-only tab. |
| **Whether the dashboard gets an EC2 tile** | Yes — add a 5th "Instances" tile to the dashboard resource grid (`app/page.tsx`). | The dashboard currently shows 4 resource tiles (Buckets / Queues / Objects / Messages). The instance count is read from the SDK-free shared store (see §0) so this does not pull the EC2 SDK into the global bundle. |
| **How the detail page handles console output** | Keep a "Console" tab, but render an honest "not available" empty-state. | Floci does **not** implement the `GetConsoleOutput` API (see §2). A browser SPA also has no Docker access, so live container logs cannot be shown. Rather than hide the tab, it explains the limitation honestly. |
| **What the "Floci internals" detail tab shows** | Keep the tab, but thinner: AMI→Docker-image mapping, measured cold-start time, instance-type note, IMDS port. **No `docker exec` command.** | Floci's `DescribeInstances` exposes no container ID, image, or port mappings (see §2), so an accurate `docker exec …` command cannot be constructed. The tab shows only what can be derived honestly. |

---

## 2. Floci EC2 — confirmed behaviour

Source: Floci's own docs — [`docs/services/ec2.md`](https://github.com/floci-io/floci/blob/main/docs/services/ec2.md)
and `docs/configuration/docker.md`. This is the ground truth for what the UI can and
cannot do.

- `RunInstances` spawns a **real Docker container** per instance. 67 EC2 operations are
  supported.
- **Not supported** (the UI must not call these): `GetConsoleOutput`, `CreateImage`,
  `CopyImage`, `DescribeInstanceTypeOfferings`, `DescribeReservedInstances`,
  `ModifyInstancePlacement`.
- **AMI catalogue — 6 fixed IDs.** The launch form must offer these as a dropdown (not a
  free-text field), because unrecognised AMI IDs — including real AWS IDs pasted from
  production — **silently default to `ami-amazonlinux2023`**, which would surprise users.

  | AMI ID | Docker image it maps to |
  |---|---|
  | `ami-amazonlinux2023` | `public.ecr.aws/amazonlinux/amazonlinux:2023` |
  | `ami-amazonlinux2` | `public.ecr.aws/amazonlinux/amazonlinux:2` |
  | `ami-ubuntu2204` | `public.ecr.aws/docker/library/ubuntu:22.04` |
  | `ami-ubuntu2004` | `public.ecr.aws/docker/library/ubuntu:20.04` |
  | `ami-debian12` | `public.ecr.aws/docker/library/debian:12` |
  | `ami-alpine` | `public.ecr.aws/docker/library/alpine:latest` |

- A default `vpc-default` (CIDR 172.31.0.0/16), three subnets, a `sg-default` security
  group, an internet gateway, and a route table are **seeded automatically per region**.
  This means `RunInstances` succeeds with no VPC/subnet input — so the launch form needs
  **no network pickers**.
- `UserData` runs on **every** AMI: Floci base64-decodes it, writes it to
  `/tmp/user-data.sh` inside the container, and runs it with `sh`.
- Security-group rules are stored and returned correctly but **not enforced** at the
  network level (Docker bridge networking handles routing).
- An IMDS-compatible metadata server runs on **port 9169** (IMDSv1 + IMDSv2).
- Tags support full CRUD: `CreateTags` / `DeleteTags` / `DescribeTags`.
- `DescribeInstances` exposes **no Floci-internal fields** — no Docker container ID, no
  image reference, no host port mappings.
- `TerminateInstances` performs a `docker rm -f`. Terminated instances remain queryable
  for ~1 hour, then are pruned.
- Instance-type CPU/memory enforcement is undocumented — assume types are **cosmetic /
  not resource-capped** until Phase 1 confirms otherwise.

---

## 3. MVP scope

**In scope:** instance list, full-page instance detail (6 tabs), launch-instance modal,
lifecycle actions (start / stop / reboot / terminate, including bulk), editable tags, the
honest Console tab. The launch form also makes read-only calls to `DescribeImages`,
`DescribeInstanceTypes`, and `DescribeSecurityGroups` to populate its dropdowns.

**Deferred** (record ideas in `IDEAS.md`, do not build):

- v0.3 — security-group rule editor, key-pair management, AMI-catalogue management, IMDS
  explorer tab.
- v0.4 — VPC / subnet / route-table UI, Elastic IPs.
- v0.5 — Auto Scaling Groups.

---

## 4. Architecture

### Routing

Add a new top-level route `/ec2`:

- `/ec2` — instance list.
- `/ec2?instance=i-…` — instance detail.

One page component (`app/ec2/page.tsx`) reads `useSearchParams()`, wraps the body in
`<Suspense>`, and branches on the `instance` param — exactly like `app/s3/page.tsx`. No
`generateStaticParams` is used, because instance IDs are unbounded (see §0).

### Bundle isolation — the one thing that is easy to get wrong

`@aws-sdk/client-ec2` is the **largest** AWS SDK v3 client by a wide margin. If it is
imported from any module that shared/global code also imports, every page of the app
downloads it and first-load size roughly doubles. To prevent that:

1. The EC2 client lives in its **own file**, `lib/aws/ec2-client.ts` — **never** add it to
   `lib/aws/clients.ts` (that file is imported by S3 and SQS code).
2. Import EC2 SDK **commands individually** (`RunInstancesCommand`, etc.) so the bundler
   can tree-shake the ~590 operations the UI never uses.
3. The sidebar's running-instance count badge and the dashboard's "Instances" tile read
   the count from `lib/hooks/use-instance-count.ts` — an SDK-free shared store (see §0).
   They must **not** call the EC2 SDK directly, or it lands in the global bundle.
4. Next.js App Router code-splits per route automatically, so as long as the EC2 SDK is
   only imported from `/ec2` route files + `lib/aws/ec2-client.ts`, it stays in the
   `/ec2` chunk. Phase 1 verifies this with a real build.

### Data layer

| File | Responsibility |
|---|---|
| `lib/aws/ec2-client.ts` | `useEc2Client()` — memoised `EC2Client` bound to `httpTarget` + `region` with dummy credentials (mirrors `useSqsClient()` in `lib/aws/clients.ts`). |
| `lib/ec2/catalog.ts` | Pure data + helpers: the AMI→Docker-image table from §2, an AMI display-label helper, an instance-state→status-colour-token map, and an `i-…` ID validation helper. No React, no SDK — fully unit-testable. |
| `lib/hooks/use-instances.ts` | `useInstances(autoRefresh)` — list query on key `['ec2','instances']`, polls every 5 s when `autoRefresh` is on. Plus `useStartInstances` / `useStopInstances` / `useRebootInstances` / `useTerminateInstances` mutations that invalidate `['ec2','instances']` on success. Mirrors `lib/hooks/use-queues.ts`. |
| `lib/hooks/use-images.ts` | `useImages()` — `DescribeImages`, long `staleTime` (the catalogue is fixed). |
| `lib/hooks/use-instance-count.ts` | SDK-free shared store (in-module value + pub-sub). The list query in `use-instances.ts` writes the running-instance count into it; the sidebar and dashboard read it. |

TanStack Query keys: `['ec2','instances']`, `['ec2','images']`, `['ec2','security-groups']`.

### Instance list

Table columns: **Name** (tag) · **Instance ID** (mono) · **Type** (badge) · **AMI**
(truncated) · **State** (coloured dot) · **Launched** (relative time) · **Public IP**
(mono) · **Tags** (collapsed/expandable). Filters: state, type, AMI, free-text search.
Bulk select with bulk start/stop/reboot/terminate. Auto-refresh toggle (5 s poll with a
pulse indicator). 44 px rows. Mirrors `components/sqs/queue-table.tsx`.

State dot colours use **existing status tokens** — pending → `--warn` (amber), running →
`--ok` (mint), stopping/stopped → `--err` (red), terminated → `--text-faint` (grey). No
new design tokens or shapes are introduced, so **there are no design deviations to flag**.

### Instance detail — full page, 6 tabs

A full in-page view (not a slide-out), consistent with how S3 bucket detail and SQS queue
detail work. Header shows name + instance ID + state badge + lifecycle action buttons.

| Tab | Content |
|---|---|
| **Overview** | State, type, AMI, launch time, AZ, IP summary, key pair. |
| **Network** | VPC, subnet, AZ, public/private IP, route info — read-only. |
| **Security** | Attached security groups + their rules, read-only, with an honest note that Floci does not network-enforce rules. |
| **Console** | Honest empty-state: Floci does not implement `GetConsoleOutput`, so live console output is unavailable. Built with the existing `EmptyState` component. |
| **Tags** | Editable list — add/remove tags via `CreateTags` / `DeleteTags`. |
| **Floci internals** | AMI→Docker-image mapping, UI-measured cold-start time, an instance-type note, and the IMDS port (9169). No `docker exec` command (see §1). |

Lifecycle buttons are **state-aware** — e.g. Start is disabled while the instance is
running — to pre-empt `IncorrectInstanceState` errors. Terminate is destructive and
irreversible (`docker rm -f`), so it goes through a confirmation dialog
(`components/ec2/terminate-instance-dialog.tsx`); start/stop/reboot apply immediately with
a toast.

### Launch instance — single-step modal

`components/ec2/launch-instance-dialog.tsx`, modelled on
`components/sqs/create-queue-dialog.tsx`. Fields: Name tag, AMI dropdown (from
`useImages`), instance-type dropdown (a curated short list — type is cosmetic in Floci),
security group (defaults to `sg-default`), key pair (optional), user-data textarea. On
submit → `RunInstances` → close modal → redirect to `/ec2?instance=i-…` → poll the state
until `running`, surfacing the measured cold-start time.

### New + modified files

**New:** `app/ec2/page.tsx`; `components/ec2/{instance-table,instance-detail,launch-instance-dialog,terminate-instance-dialog}.tsx`;
`lib/aws/ec2-client.ts`; `lib/hooks/{use-instances,use-images,use-instance-count}.ts`;
`lib/ec2/catalog.ts`; `scripts/seed-ec2.mjs`; `tests/ec2.test.ts`.

**Modified:** `lib/services.ts` (set `ec2.active = true`); `components/shell/app-sidebar.tsx`
(route `ec2` → `/ec2`, add running-count badge); `components/shell/command-palette.tsx`
(route `ec2` → `/ec2`, add a "Launch instance" action); `lib/snippets/types.ts`
(`group` union gains `"EC2"`; `SnippetContext` gains EC2 fields); `lib/snippets/registry.ts`
(EC2 snippet topics); `lib/errors.ts` (EC2 error branches); `lib/hooks/use-recents.ts`
(`ResourceKind` gains `"instance"`); `app/page.tsx` (5th dashboard tile); `scripts/seed.sh`;
`package.json`; `README.md`; `FLOCI_QUIRKS.md`.

---

## 5. Phases

Six phases, each ending in a **review gate** — stop, show the work, wait for sign-off
before continuing. Estimates assume Phase 1 surfaces no blocker.

| Phase | Scope | Est. |
|---|---|---|
| **1 — Research spike** | `scripts/smoke-ec2.mjs`; add `@aws-sdk/client-ec2`; measure bundle; write `FLOCI_QUIRKS.md` rows. **No UI.** | 0.5 d |
| **2 — Data layer** | EC2 client, hooks, `catalog.ts`, error branches, helper unit tests. | 1 d |
| **3 — Instance list** | `/ec2` list route, table, filters, bulk select, auto-refresh, empty state; flip service active; sidebar wiring. | 1.5 d |
| **4 — Launch** | Launch modal → `RunInstances` → redirect + watch `pending→running`; EC2 snippet topics. | 1 d |
| **5 — Instance detail** | Full-page detail, 6 tabs, lifecycle actions, terminate confirm, SDK snippet wired. | 1.5 d |
| **6 — Polish** | Seed script, command palette, dashboard tile, README, tests, final quirks pass. | 1 d |

**Total ≈ 6.5–8 days.**

---

## 6. `FLOCI_QUIRKS.md` rows to add

`FLOCI_QUIRKS.md` is the project's log of Floci-vs-real-AWS divergences. Add a row for
each of these as it is confirmed (Phase 1 for the first four):

- `GetConsoleOutput` is not implemented — the UI's Console tab shows an honest
  "unavailable" state instead of live console output.
- Security-group rules are stored and returned but not network-enforced.
- Unknown AMI IDs (including real AWS IDs) silently default to `ami-amazonlinux2023`.
- `DescribeInstances` exposes no container ID / image / port fields.
- Instance types are likely not resource-capped (confirm in Phase 1).

---

## 7. Open questions for the Phase 1 spike

These could not be answered from the docs and must be confirmed against a running Floci
(`docker run --rm -p 4566:4566 floci/floci:latest`):

- Floci's Docker container-naming convention (background context only — not a feature).
- Whether instance types apply any cgroup CPU/memory limits.
- The real-world `RunInstances` `pending → running` latency.
- Whether stopped instances survive a Floci restart (depends on `FLOCI_STORAGE_MODE`).
- The measured size of the `@aws-sdk/client-ec2` route chunk after `npm run build`.

---

## 8. Implementation checklist (do in order)

Each phase ends with a **gate**: stop, show the result, wait for review.

### Phase 1 — Research spike & de-risk
- [ ] Add `@aws-sdk/client-ec2` to `package.json` dependencies (call it out in the PR — new dependency).
- [ ] Write `scripts/smoke-ec2.mjs`, modelled on `scripts/smoke-multipart-s3.mjs`:
      reachability probe → `RunInstances` → poll `DescribeInstances` until `running`
      (record the latency) → `TerminateInstances` → confirm it reaches `terminated`.
- [ ] During the smoke run, inspect `docker ps` to learn Floci's container-naming convention.
- [ ] Check whether instance types apply Docker `--cpus` / `--memory` limits.
- [ ] Check whether a stopped instance survives a Floci container restart.
- [ ] Run `npm run build`; measure the `@aws-sdk/client-ec2` chunk size; confirm it is
      isolated to the `/ec2` route chunk and that first-load size is unchanged (~400 KB gzip).
- [ ] Add the rows from §6 to `FLOCI_QUIRKS.md`.
- [ ] **Gate** — review findings before any UI is built.

### Phase 2 — Data layer
- [ ] `lib/aws/ec2-client.ts` — `useEc2Client()`, memoised on `httpTarget` + `region`,
      dummy credentials. New file; do **not** add EC2 imports to `lib/aws/clients.ts`.
- [ ] `lib/ec2/catalog.ts` — AMI→image table, AMI label helper, instance-state→status-token
      map, `i-…` ID validation helper. Pure functions only.
- [ ] `lib/hooks/use-instances.ts` — `useInstances(autoRefresh)` list query
      (`['ec2','instances']`, 5 s poll) plus start/stop/reboot/terminate mutations that
      invalidate the list. Model on `lib/hooks/use-queues.ts`.
- [ ] `lib/hooks/use-images.ts` — `useImages()` over `DescribeImages` with a long `staleTime`.
- [ ] `lib/hooks/use-instance-count.ts` — SDK-free shared store (in-module value + pub-sub),
      written by the list query, read by sidebar + dashboard.
- [ ] `lib/errors.ts` — add branches for `InvalidInstanceID.NotFound`,
      `InvalidAMIID.NotFound`, `IncorrectInstanceState`, and a "Floci's EC2 needs Docker
      daemon access" hint.
- [ ] `lib/hooks/use-recents.ts` — add `"instance"` to the `ResourceKind` union.
- [ ] `tests/ec2.test.ts` — unit-test the `catalog.ts` helpers (AMI mapping, ID parsing,
      state→token mapping).
- [ ] **Gate.**

### Phase 3 — Instance list route
- [ ] `app/ec2/page.tsx` — `<Suspense>` wrapper + query-string router (list vs `?instance=`).
- [ ] `components/ec2/instance-table.tsx` — the 8 columns from §4, sortable, 44 px rows,
      row-hover actions.
- [ ] Filters: state, type, AMI, free-text search across name / ID / tags.
- [ ] Bulk select + bulk start/stop/reboot/terminate, with partial-failure reporting in
      the result toast (e.g. "3 started, 2 skipped — already running").
- [ ] Auto-refresh toggle (5 s poll with pulse), mirroring the SQS list.
- [ ] Empty state via the existing `EmptyState` component (icon `Server`, the
      `aws … ec2 run-instances …` CLI, a "Launch instance" CTA).
- [ ] Set `ec2.active = true` in `lib/services.ts`.
- [ ] `components/shell/app-sidebar.tsx` — route the `ec2` entry to `/ec2`; add the
      running-count badge fed by `use-instance-count.ts`.
- [ ] `components/shell/command-palette.tsx` — route the `ec2` service entry to `/ec2`.
- [ ] Confirm `app/services/[slug]/page.tsx`'s `generateStaticParams` no longer emits a
      stale `/services/ec2` page now that EC2 is active.
- [ ] **Gate** — "see your instances".

### Phase 4 — Launch instance
- [ ] `components/ec2/launch-instance-dialog.tsx` — single-step modal: Name tag, AMI
      dropdown (`useImages`), instance-type dropdown (curated list), security group
      (default `sg-default`), key pair (optional), user-data textarea. Model on
      `components/sqs/create-queue-dialog.tsx`.
- [ ] Wire submit → `RunInstancesCommand` → close modal → redirect to
      `/ec2?instance=i-…` → poll state until `running`, surfacing the measured cold-start.
- [ ] `lib/snippets/types.ts` — add `"EC2"` to the `group` union; add `instanceId`,
      `amiId`, `instanceType` to `SnippetContext`.
- [ ] `lib/snippets/registry.ts` — add topics `ec2-run-instances`, `ec2-describe-instances`,
      `ec2-terminate-instances`, each rendering boto3 / js-v3 / java-v2 / cli.
- [ ] **Gate.**

### Phase 5 — Instance detail (full page)
- [ ] `components/ec2/instance-detail.tsx` — header (name + ID + state badge + lifecycle
      actions), breadcrumb, and `pushRecent("instance", …)` on mount.
- [ ] Tabs: Overview / Network / Security / Console / Tags / Floci internals (see §4).
- [ ] Console tab — honest empty-state explaining `GetConsoleOutput` is unsupported.
- [ ] Tags tab — editable, wired to `CreateTags` / `DeleteTags`.
- [ ] Floci-internals tab — AMI→image mapping, measured cold-start, instance-type note,
      IMDS port 9169. No `docker exec` command.
- [ ] State-aware lifecycle buttons; `components/ec2/terminate-instance-dialog.tsx` for the
      destructive Terminate confirm.
- [ ] Wire `SdkSnippetDialog` with the EC2 topics, pre-filled with the current instance.
- [ ] **Gate.**

### Phase 6 — Polish, seed, docs, tests
- [ ] `scripts/seed-ec2.mjs` — launch 3–5 demo instances of varied types and states;
      idempotent (reuse existing ones).
- [ ] Add the `seed-ec2.mjs` invocation to `scripts/seed.sh`; add a `seed:ec2` script to
      `package.json`.
- [ ] `components/shell/command-palette.tsx` — add a "Launch instance" action; render
      `instance`-kind entries in the Recent section.
- [ ] `app/page.tsx` — add the 5th "Instances" dashboard tile (count from
      `use-instance-count.ts`).
- [ ] `README.md` — add an EC2 line to the feature list + one EC2 instance-list screenshot.
- [ ] EC2 snippet tests — the registry-shape test auto-covers new topics; add a targeted
      test for instance-ID propagation through the EC2 templates.
- [ ] Final `FLOCI_QUIRKS.md` pass for anything discovered during the build.
- [ ] **Gate.**
