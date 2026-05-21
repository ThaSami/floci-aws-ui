# Floci ≠ AWS — known quirks

Catalog of behaviours where Floci and real AWS diverge, with how Floci UI
handles each. Every entry is a workaround we *chose* to keep, not a bug we'd
prefer to fix. The goal is honesty for users — and a reference so future
contributors don't have to re-derive these in a debugger.

Adding to this file is part of the working agreement: any Floci-vs-AWS
divergence that the code papers over gets a row here, with a one-line "what
the user sees" and a pointer to the file that handles it.

---

## URLs returned by Floci embed `FLOCI_HOSTNAME`

**What real AWS does:** S3 presigned URLs and SQS `QueueUrl` values come back
with the canonical AWS hostname (e.g. `s3.us-east-1.amazonaws.com`).

**What Floci does:** Returns whatever `FLOCI_HOSTNAME` is set to. In
`docker compose` setups where the operator wires `FLOCI_HOSTNAME=floci`,
returned URLs look like `http://floci:4566/...` — the browser running on
the host can't resolve `floci`.

**How Floci UI handles it:** Every returned URL goes through
[`rewriteFlociUrl`](./lib/floci/rewriteUrl.ts) before display or copy. We
swap protocol, hostname, **and port** independently — setting `URL.host` to
a port-less string keeps the original port, which is its own minor footgun
covered in `tests/rewriteUrl.test.ts`. The shipped `docker-compose.yml`
also sets `FLOCI_HOSTNAME=localhost` so users see paste-ready URLs out of
the box.

## `FLOCI_AUTH_VALIDATE_SIGNATURES=false` by default

**What real AWS does:** Always validates SigV4. Bad credentials → 403 with
a clear error.

**What Floci does:** With the default off, *any* credentials are accepted
silently. Real auth bugs in user code aren't surfaced until they hit
production.

**How Floci UI handles it:** [`lib/errors.ts`](./lib/errors.ts) maps the
specific error string Floci returns when validation *is* on into a hint
that calls out the flag. Dummy credentials (`accessKeyId: "test"`,
`secretAccessKey: "test"`) are bundled into every client we instantiate.

## No native `GET /version` endpoint

**What real AWS does:** Service-specific.

**What Floci does:** Only `/_localstack/health` (carried over from
LocalStack-compat) is reachable for metadata. No build version, no list of
enabled services.

**How Floci UI handles it:** Connection status uses
`/_localstack/health` only — the version chip slot stays empty until
Floci ships a `/_floci/version` endpoint. We've filed
[floci-io/floci#TBD](https://github.com/floci-io/floci/issues) (TODO: open
this issue properly).

## Account ID derived from access key

**What real AWS does:** Account ID is fixed per AWS account.

**What Floci does:** A 12-digit access key gets used as the account ID;
otherwise `FLOCI_DEFAULT_ACCOUNT_ID` (defaults to `000000000000`).

**How Floci UI handles it:** We don't display the account ID prominently.
SDK snippets use `accessKeyId: "test"` so account-aware paths default to
the `000000000000` fallback, matching what the user will see in returned
ARNs.

## CORS not exposed by default

**What real AWS does:** Per-service CORS headers, configurable per resource
(e.g. S3 bucket CORS rules).

**What Floci does:** No CORS headers out of the box.
[PR floci-io/floci#849](https://github.com/floci-io/floci/pull/849) (open,
not merged as of 2026-05-17) adds opt-in
`FLOCI_SECURITY_EXTRA_CORS_ALLOWED_ORIGINS`.

**How Floci UI handles it:** Bundled nginx reverse-proxies the SDK at
`/_floci/aws/*` so the browser only ever speaks same-origin. This works
against every Floci version — no upstream merge required. If a user wants
to point the UI at a remote Floci, they'll need PR #849 merged or to
forward through their own proxy.

## SQS `PurgeQueue` doesn't enforce the 60 s cooldown

**What real AWS does:** Real SQS rejects `PurgeQueue` for 60 s after the
last one. Same for `CreateQueue` of a recently-deleted name.

**What Floci does:** No cooldown in our testing — purges run back-to-back.

**How Floci UI handles it:**
[`components/sqs/purge-queue-dialog.tsx`](./components/sqs/purge-queue-dialog.tsx)
mentions this explicitly in the confirmation copy so users don't get
surprised in production.

## `StartMessageMoveTask` is the SQS-native redrive API

**What real AWS does:** Introduced in 2023 — moves DLQ messages back to
sources asynchronously. Returns a `TaskHandle`.

**What Floci does:** Floci supports this on recent versions. Older builds
may surface an `InvalidAction` error.

**How Floci UI handles it:**
[`components/sqs/redrive-dialog.tsx`](./components/sqs/redrive-dialog.tsx)
calls the SDK directly. On error, `toastError` shows the API exception
verbatim — there's nothing the UI can do to backfill the capability if the
runtime lacks it.

## EC2 `GetConsoleOutput` is not implemented

**What real AWS does:** Returns the last 64 KB of console output for an instance.

**What Floci does:** Does not implement `GetConsoleOutput` — there is no hypervisor console to read from because instances are Docker containers.

**How Floci UI handles it:** The Console tab in [`components/ec2/instance-detail.tsx`](./components/ec2/instance-detail.tsx) renders an honest empty-state explaining the limitation instead of hiding the tab.

## EC2 security-group rules are stored but not network-enforced

**What real AWS does:** Security-group rules are actual firewall rules enforced at the hypervisor / NIC level.

**What Floci does:** Rules are stored and returned correctly by `DescribeSecurityGroups`, but Docker bridge networking handles routing — the rules are not enforced.

**How Floci UI handles it:** The Security tab shows a clear notice: "Security-group rules are stored and returned by Floci but not network-enforced." ([`components/ec2/instance-detail.tsx`](./components/ec2/instance-detail.tsx))

## Unknown EC2 AMI IDs silently default to `ami-amazonlinux2023`

**What real AWS does:** Returns `InvalidAMIID.NotFound` for unknown AMI IDs.

**What Floci does:** Unrecognised AMI IDs (including real AWS IDs pasted from production) silently fall back to `ami-amazonlinux2023`.

**How Floci UI handles it:** The launch-form AMI dropdown only offers the 6 built-in AMI IDs ([`lib/ec2/catalog.ts`](./lib/ec2/catalog.ts)), and `lib/errors.ts` maps `InvalidAMIID.NotFound` to a hint that calls this out.

## EC2 `DescribeInstances` exposes no container internals

**What real AWS does:** `DescribeInstances` returns hypervisor-level metadata.

**What Floci does:** Returns no Docker container ID, image reference, or host port mappings. The UI cannot construct an accurate `docker exec …` command.

**How Floci UI handles it:** The Floci internals tab shows only what can be derived honestly (AMI→image mapping, instance-type note, IMDS port). No `docker exec` command is fabricated. ([`components/ec2/instance-detail.tsx`](./components/ec2/instance-detail.tsx))

## EC2 instance types are likely not resource-capped

**What real AWS does:** Instance types enforce real CPU and memory limits via the hypervisor.

**What Floci does:** Types appear to be cosmetic — no cgroup CPU or memory limits are applied in our testing.

**How Floci UI handles it:** The launch form and Floci internals tab both note: "Instance types are cosmetic in Floci — no CPU or memory limits are currently enforced."
## Security group rules are stored but not enforced

**What real AWS does:** Security groups act as a virtual firewall. Inbound
and outbound rules are enforced at the network level — instances cannot
exchange traffic that doesn't pass a matching rule.

**What Floci does:** Floci stores SG rules over the EC2 API and returns
them faithfully via `DescribeSecurityGroups`, but does **not** filter any
network traffic based on them. Docker bridge networking handles
container-to-container connectivity directly.

**How Floci UI handles it:** Every rule in
[`components/security-groups/sg-rule-table.tsx`](./components/security-groups/sg-rule-table.tsx)
renders with an `api-only` pill (with tooltip explaining the divergence).
The SG detail page closes with a warn-soft "Floci internals" strip that
spells out "Rules are stored, not enforced." The Add Rule dialog notes the
same. Users who want network enforcement need real AWS — Floci is
intentionally a metadata-fidelity emulator, not a packet-filter.

## VPCs and subnets are API metadata only

**What real AWS does:** VPCs partition a regional network; subnets carve
AZ-pinned address space; route tables and IGWs control where traffic flows.
All of it is enforced.

**What Floci does:** Stores all of the above as API objects. Container
networking ignores them entirely — instances in different "VPCs" remain
reachable to each other via the Docker bridge.

**How Floci UI handles it:**
[`components/vpc/vpc-detail.tsx`](./components/vpc/vpc-detail.tsx) closes
with a "Floci internals" strip that explains the situation and links to the
Floci docs. Subnet write operations (`CreateSubnet`, `DeleteSubnet`) are
deferred to v0.3 — read-only listing is enough to verify IaC parity for
MVP.

## Default VPC provisions lazily on first regional use

**What real AWS does:** Default VPC, default subnets, default IGW, default
SG all exist from account-creation.

**What Floci does:** Calls them into being on first EC2 / VPC API call in
a region — `vpc-default` (`172.31.0.0/16`), three subnets across AZs a/b/c,
default SG, default IGW. Users hitting `DescribeVpcs` against a fresh
region see an empty list until something triggers provisioning.

**How Floci UI handles it:** The `/vpc` empty state nudges the user with
two CTAs: "Provision default VPC" (calls `CreateDefaultVpc`) and "Create
custom VPC" (opens the create dialog). Both CLI invocations show under the
empty state verbatim. We never auto-call `CreateDefaultVpc` on a GET-style
list render — keeps the "GET = safe" mental model honest.

## Subnet creation is API metadata only

**What real AWS does:** `CreateSubnet` carves AZ-pinned address space inside
a VPC and the AZ pinning is enforced — instances launched into a subnet end
up on hardware in that AZ, with the subnet's CIDR for their primary ENI.

**What Floci does:** Stores the subnet object — `SubnetId`, `CidrBlock`,
`AvailabilityZone`, `MapPublicIpOnLaunch`, tags — and returns it faithfully
via `DescribeSubnets`. Does **not** create a real network namespace, does
not enforce the CIDR, and Docker containers ignore the AZ field entirely.

**How Floci UI handles it:**
[`components/vpc/create-subnet-dialog.tsx`](./components/vpc/create-subnet-dialog.tsx)
performs CIDR-within-CIDR + overlap validation client-side
([`lib/floci/cidr.ts`](./lib/floci/cidr.ts), unit-tested in
`tests/cidr.test.ts`) so the API call doesn't fail noisily, and matches
AWS's /16…/28 prefix range. The VPC detail's "Floci internals" strip
already calls out that subnets are metadata-only — the create dialog
inherits that framing without repeating it.

## Route table routes are stored, not enforced

**What real AWS does:** Route tables control packet forwarding. A
`0.0.0.0/0` → IGW route makes a subnet "public"; without it, the subnet
is "private."

**What Floci does:** Floci stores `CreateRoute` entries faithfully and
returns them via `DescribeRouteTables`, but Docker bridge networking
ignores them. All subnets are equally reachable regardless of routes.

**How Floci UI handles it:** Every explicit route in
[`components/route-tables/routes-table.tsx`](./components/route-tables/routes-table.tsx)
renders with an `api-only` pill. When a `0.0.0.0/0` → IGW route exists,
a peach-accented "make subnet public" hint surfaces on the routes
section (dismissable). The RT detail's Floci internals strip spells out
that routes are stored, not enforced.

## Internet gateways are API metadata only

**What real AWS does:** An attached IGW + routed table controls internet
egress. Detaching drops the path.

**What Floci does:** No actual NAT or egress filtering happens. Attaching
/ detaching an IGW is pure bookkeeping.

**How Floci UI handles it:** The IGW detail page
([`components/internet-gateways/igw-detail.tsx`](./components/internet-gateways/igw-detail.tsx))
shows a warn-soft strip: "Floci stores IGW attachments in the EC2 API but
does not enforce them — no real NAT or egress filtering happens." The
`api-only` pill is shared from `components/common/api-only-pill.tsx`.

## `ReplaceRouteTableAssociation` is missing

**What real AWS does:** `ReplaceRouteTableAssociation` atomically swaps a
subnet's route table in one call.

**What Floci does:** The documented API does not include
`ReplaceRouteTableAssociation`. The UI handles "move subnet between RTs"
as a two-step disassociate-then-associate flow.

**How Floci UI handles it:** The Associate Subnet dialog
([`components/route-tables/associate-subnet-dialog.tsx`](./components/route-tables/associate-subnet-dialog.tsx))
catches `Resource.AlreadyAssociated` and chains a disassociate +
re-associate. A FLOCI_QUIRKS row documents the missing endpoint. Upstream
issue: [floci-io/floci#TBD](https://github.com/floci-io/floci/issues).
