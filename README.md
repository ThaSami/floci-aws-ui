# Floci UI

A beautiful, fast browser client for [Floci](https://github.com/floci-io/floci) — the free open-source local AWS emulator.

Drop it next to Floci in `docker compose up` and your local S3 buckets, SQS queues, and EC2 instances appear in your browser at `http://localhost:8080`. No cloud account, no quota, no cost.

> **Status:** [v0.1.0](https://github.com/ThaSami/floci-aws-ui/releases/tag/v0.1.0) shipped. S3, SQS, VPC, Security Groups, EC2, Route Tables, and Internet Gateways are fully wired — every other AWS service has a placeholder page with the canonical CLI and a vote button. See the [roadmap](#roadmap).

<p align="center">
  <img src="screenshots/dashboard-light.png" alt="Floci UI dashboard — light theme" width="445" />
  <img src="screenshots/dashboard-dark.png" alt="Floci UI dashboard — dark theme" width="445" />
</p>

---

## Screenshots

| | | |
|---|---|---|
| ![S3 — buckets](screenshots/s3-buckets.png) | ![S3 — objects](screenshots/s3-objects.png) | ![SQS — queues](screenshots/sqs-queues.png) |
| **S3 — buckets across regions** | **S3 — object browser** | **SQS — queues + DLQ pairing** |
| ![SQS — queue detail](screenshots/sqs-queue-detail.png) | ![VPC — detail](screenshots/vpc-detail.png) | ![SG — rule editor](screenshots/sg-rule-editor.png) |
| **SQS — send / peek / receive on one screen** | **VPC — subnets + IGW + RT cross-references** | **Security Groups — inbound/outbound + `api-only` pills** |
| ![Route Tables — make a subnet public](screenshots/route-table-detail.png) | ![EC2 — Docker-backed instances](screenshots/ec2-instances.png) | ![SDK snippet — paste-ready code](screenshots/sdk-snippet-light.png) |
| **Route Tables — `0.0.0.0/0 → IGW`, public-subnet recipe** | **EC2 — instances + IMDS + UserData** | **SDK snippet — boto3 / JS v3 / Java v2 / CLI** |

---

## Why

Floci ships as a 40 MB Docker image and serves 45 AWS services on `http://localhost:4566`, but it has no built-in UI. Floci UI is the missing browser pane: a tasteful, dev-tool-quality interface that lets you poke at your local resources the way you'd poke at the AWS Console — only fast, friendly, and offline.

- **AWS Console's mental model**, executed with modern dev-tool polish.
- **Same-origin proxy by default** — works against any Floci version, no CORS configuration required.
- **Dark and light themes** get equal care. Warm cream and midnight navy, single peach accent.
- **Empty states teach** — every "nothing here" screen shows the exact `aws --endpoint-url …` command to bootstrap.
- **SDK snippets** generate paste-ready code in boto3, AWS SDK v3 (JS/TS), AWS SDK v2 (Java), and the AWS CLI, pre-filled with the current endpoint and resource.
- **Built for static export** — the entire UI is a static SPA. EC2 SDK code-splits into its own route chunk so first-load stays ~400 KB gzip.

## Quickstart

The fastest path is `docker compose up`:

```bash
git clone https://github.com/ThaSami/floci-ui.git
cd floci-ui
docker compose up
```

Then open <http://localhost:8080>. Floci listens on `:4566`; the bundled nginx proxies your browser's same-origin requests at `/_floci/aws/*` over to it, so nothing else needs configuring.

To seed sample data so the UI isn't empty:

```bash
npm install                     # one-time
npm run seed                    # everything in one shot (buckets + objects + queues)
```

The unified script wraps four focused ones if you want partial seeds:

```bash
npm run seed:buckets            # 6 buckets in mixed regions
npm run seed:objects            # ~70 objects with a mix of types and depths
npm run seed:queues             # 7 queues (Standard + FIFO + DLQ pair)
npm run seed:ec2                # 5 EC2 instances (mixed AMIs and types)
npm run seed:networking         # default VPC + custom VPC + 4 SGs with realistic rule sets
```

## Architecture at a glance

```
Browser  ───→  http://localhost:8080  ──→  nginx (in floci-ui container)
                                            ├── /            → static SPA
                                            ├── /_floci/aws/*→ proxy_pass  ──→  floci:4566
                                            ├── /_floci/health → proxy_pass
                                            └── /_floci/config.js → runtime config (envsubst at start)
```

- **No CORS dance.** The SPA never speaks directly to Floci; everything is same-origin via nginx.
- **The endpoint shown in the top bar** (`FLOCI_DISPLAY_URL`) is separate from what nginx actually targets (`FLOCI_ENDPOINT`). This means SDK snippets show what *your app* would target, even though the SPA itself goes via the proxy.

## Local development

```bash
nvm use                         # Node 20.20.2
npm install
npm run dev                     # http://localhost:3000
```

In dev, Next.js does the proxying via `next.config.ts` rewrites (`/_floci/aws/* → http://localhost:4566/*`), so you need Floci running locally:

```bash
docker run --rm -p 4566:4566 floci/floci:latest
```

Useful scripts:

| Command | What it does |
|---|---|
| `npm run dev` | Turbopack dev server with rewrites |
| `npm run build` | Static export to `out/` |
| `npm run typecheck` | `tsc --noEmit`, strict |
| `npm test` | Vitest run (pure-function suite) |
| `npm run test:coverage` | Vitest with v8 coverage |
| `npm run seed:buckets / seed:objects / seed:queues / seed:ec2` | Populate Floci with demo data |
| `npm run smoke:multipart` | Sanity check `lib-storage` multipart against Floci |
| `npm run smoke:ec2` | Sanity check EC2 RunInstances → DescribeInstances → TerminateInstances |

## Configuration

The nginx-wrapped runtime container reads three env vars at start:

| Variable | Default | Purpose |
|---|---|---|
| `FLOCI_ENDPOINT` | `http://localhost:4566` | **Internal** address nginx proxies to. Inside compose this is `http://floci:4566`. |
| `FLOCI_DISPLAY_URL` | matches `FLOCI_ENDPOINT` | **What the UI shows** in the top bar and SDK snippets — should be reachable from your machine, not from inside the network. |
| `FLOCI_DEFAULT_REGION` | `us-east-1` | Default AWS region the SDK clients claim. |

The entrypoint renders `nginx.conf.template` and writes `/usr/share/nginx/html/_floci/config.js` so the SPA can read them at first paint without a hard refresh after a re-bake.

## Tech stack

Locked. New dependencies get flagged in PRs.

- **Next.js 16** App Router, configured for `output: 'export'` in production
- **React 19**, TypeScript strict, Tailwind CSS 4
- **shadcn/ui on `@base-ui/react`** (not Radix — uses `render={<X/>}` instead of `asChild`)
- **TanStack Query 5** for all server state
- **AWS SDK v3** (`@aws-sdk/client-s3`, `@aws-sdk/client-sqs`, `@aws-sdk/client-ec2`, `@aws-sdk/lib-storage`, `@aws-sdk/s3-request-presigner`)
- **Vitest** + happy-dom for unit tests (pure-function suite)

## Roadmap

The MVP is intentionally **two beautiful screens, polished placeholders for everything else**.

| Phase | Status |
|---|---|
| Scaffold + app shell + sidebar (45 services) | ✅ |
| Infra wiring (clients, query, health, errors) | ✅ |
| S3 — buckets, objects, upload (multipart), presigned URLs | ✅ |
| SQS — queues, send / receive / peek, DLQ + redrive | ✅ |
| EC2 — instances, launch, lifecycle, tags, snippets | ✅ |
| VPC — list / detail with subnets, create / delete, default-VPC nudge | ✅ |
| Security Groups — list / detail with inbound + outbound rule editor, api-only enforcement pill | ✅ |
| Polish — SDK snippet dialog, empty states, command palette, tests | ✅ |
| Distribution — Docker image, compose, docs | ✅ (you are here) |
| CI — Actions for build / lint / test / image publish | next |
| **Service-of-the-month** | community vote |

Coming-soon services each have a "👍 Vote for this next" button on their page. The order we ship them in is yours to influence — file an issue or hit the [Floci discussions](https://github.com/floci-io/floci/discussions).

## Contributing

PRs welcome. Conventional commits (`feat(s3): …`), small, focused. The repo has a few hard rules in [`CLAUDE.md`](./CLAUDE.md):

- Floci-vs-real-AWS divergences get a row in [`FLOCI_QUIRKS.md`](./FLOCI_QUIRKS.md), not silent workarounds.
- Out-of-scope ideas go to [`IDEAS.md`](./IDEAS.md), not into code.
- New dependencies get flagged in the PR — that includes sub-packages of locked SDKs.
- Design deviations get flagged with file paths + screenshots + one-sentence "why".

The locked design system lives in [`app/globals.css`](./app/globals.css) (tokens + `.fci-*` brand classes) and the locked-stack notes in [`CLAUDE.md`](./CLAUDE.md).

## License

MIT. See [LICENSE](./LICENSE).

Floci itself is MIT-licensed as well — see [floci-io/floci](https://github.com/floci-io/floci). This project is community-built and not affiliated with the Floci maintainers (yet — talk to us if you'd like it to be).
