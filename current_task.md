# Floci UI — v0.3 Networking Completion: Route Tables + Internet Gateways
 
> **This is a handoff document.** It assumes no prior context from the planning session. Anyone — human or agent — should be able to read it cold and start at Phase 1 after verifying §3.
 
---
 
## 1. Context
 
The v0.3 networking story closes here. Already shipped on `main` as of this plan:
 
- S3, SQS — full features
- VPC + Security Groups — full CRUD, including subnet create/delete inside VPC detail
- EC2 instances — list, detail, launch, terminate (via `xaleel`'s parallel branch, merged in PR #1)
- `@aws-sdk/client-ec2` is in `package.json` (added in the VPC + SG feature)
- `lib/floci/cidr.ts` with `parseIpv4Cidr`, `cidrContains`, `cidrsOverlap`, `validateSubnetCidr` — reusable for route destinations
 
This feature adds **Route Tables** and **Internet Gateways**. The killer demo is the "make a subnet public" recipe end-to-end through the UI: create custom VPC → create subnet → create IGW → attach IGW → create route table → add `0.0.0.0/0` route → associate to subnet. All visible state in the UI maps to a real Floci API call (routes and attachments are stored, not enforced).
 
Locked design system, working agreement, and conventions live in **`CLAUDE.md`**, **`FLOCI_QUIRKS.md`**, **`IDEAS.md`**, and **`lib/services.ts`**. Treat those as authoritative — this document defers to them on style and process.
 
## 2. Confirmed Floci behaviour
 
Source: `https://floci.io/floci/services/ec2/` plus existing FLOCI_QUIRKS rows.
 
| Topic | Reality | Plan impact |
|---|---|---|
| **Route table ops** | `CreateRouteTable`, `DescribeRouteTables`, `DeleteRouteTable`, `AssociateRouteTable`, `DisassociateRouteTable`, `CreateRoute`, `DeleteRoute`. **`ReplaceRoute` and `ReplaceRouteTableAssociation` are not documented as supported.** | "Move subnet between RTs" is a two-step UX: disassociate first, then associate. Don't ship a single-call replace path. |
| **Main RT** | Default VPC ships with `rtb-default` auto-associated to the VPC. Every new VPC presumably gets one too — verify on first create. | UI shows a "Main" badge on the auto-RT. Refuse Delete on a Main RT (matches AWS). |
| **Route targets accepted** | Doc doesn't enumerate; Floci almost certainly accepts arbitrary strings (it's metadata). | UI surfaces a curated picker (IGW, instance, ENI) with proper data-driven dropdowns. Unknown target strings still round-trip. |
| **IGW ops** | `CreateInternetGateway`, `DescribeInternetGateways`, `DeleteInternetGateway`, `AttachInternetGateway`, `DetachInternetGateway`. | Full CRUD in MVP. |
| **Default IGW** | Default VPC has `igw-default` pre-attached. | UI shows attachment state on IGW detail + a small "default" pill. |
| **Multiple IGWs per VPC** | Doc silent; AWS rule is "one IGW per VPC at a time" — Floci probably allows multiple stored attachments. | UI's "Attach to VPC" picker shows VPCs that don't already have an IGW attached, with a "1 already attached" hint for those that do. Refuse to attach a second client-side. |
| **Enforcement** | **Metadata-only.** "Routes and IGW attachments are API-queryable but do not restrict actual container traffic flow." | Per-route "api-only" pill (matching the SG rule pattern). Floci-internals strips on both detail pages. Three new FLOCI_QUIRKS rows: routes-not-enforced, IGWs-not-NAT, ReplaceRouteTableAssociation-missing. |
 
## 3. Pre-flight verification (the next dev runs this before scaffolding)
 
Run on a fresh clone of `main`:
 
```bash
git pull origin main
grep -E '@aws-sdk/client-(ec2|s3|sqs)' package.json
ls app/ec2 app/vpc app/security-groups
ls components/ec2 components/vpc/create-subnet-dialog.tsx
ls lib/floci/cidr.ts lib/hooks/use-instances.ts
```
 
Every line above must return a hit. If anything's missing, the dependent feature isn't merged yet — surface that before scaffolding.
 
## 4. Tech debt to clear in Phase 1 (discovered during planning)
 
These exist on `main` *today* and would compound if ignored. Resolve them at the **top of Phase 1**, before any new RT/IGW code lands.
 
### 4a. Duplicate `useEc2Client` clients
 
`lib/aws/ec2.ts` (introduced with the VPC + SG feature) and `lib/aws/ec2-client.ts` (introduced with the EC2 branch) both export an identical `useEc2Client()` hook. Imports today:
 
- `lib/hooks/use-vpcs.ts`, `use-vpc-detail.ts`, `use-security-groups.ts`, `use-security-group-detail.ts`, `use-sg-rules.ts`, `use-used-by-instances.ts` → `@/lib/aws/ec2`
- `lib/hooks/use-instances.ts` → `@/lib/aws/ec2-client`
 
Net effect: every render that touches both surfaces (e.g. an SG detail page on a VPC with EC2 instances) instantiates **two** memoised EC2Clients with identical config. Wasteful, and a footgun the day someone "fixes" one wrapper without realising the other exists.
 
**Fix:** keep `lib/aws/ec2.ts` (matches the `clients.ts` bare-name convention used for S3/SQS, has the better doc comment), redirect the one import in `use-instances.ts`, and delete `lib/aws/ec2-client.ts`. The implementation difference between the two is only a stray top-level `"use client"` directive (unnecessary in a pure-export hook module) and doc-comment wording.
 
### 4b. Dual lockfiles
 
`package-lock.json` AND `yarn.lock` are both checked in (the EC2 branch committed a `yarn.lock`). CI installs with `npm ci`. Yarn.lock is dead weight and can resolve to a divergent dependency tree on a developer who happens to run `yarn`.
 
**Fix:** `git rm yarn.lock` and add `yarn.lock` to `.gitignore`. Note this in the Phase 1 commit body so the EC2 author sees the rationale.
 
### 4c. Leftover planning artefact
 
`docs/ec2_plan.md` got merged with the EC2 surface. Not breaking anything, but `docs/` doesn't exist for any other surface's planning notes. Either move to `~/.claude/plans/` archive (matches where this plan lives) or leave alone. Recommend leaving alone — it's a one-time cost not worth churning a commit on.
 
## 5. Architecture decisions
 
### 5a. Sidebar layout → **Option A** (separate entries)
 
Route Tables and Internet Gateways get their own sidebar entries under **Networking**, alongside VPC and Security Groups. Rationale:
 
- Matches the existing convention (every active service has its own sidebar entry).
- Matches AWS Console — RT and IGW are top-level pages there too.
- Each resource gets a bookmarkable URL (`/route-tables?rt=rtb-…`, `/internet-gateways?igw=igw-…`) shareable across team chat.
- Inside VPC detail, surface cross-references (a "Route tables" section linking to `/route-tables?vpc=vpc-…` filtered, an "Internet gateway" row showing the attached IGW with a link to its detail). Best of both worlds without breaking the sidebar grammar.
 
Networking sidebar after this feature: VPC, Security Groups, Route Tables, Internet Gateways (4 active) + API Gateway, Route 53, ELB v2 (3 coming-soon). Manageable density.
 
### 5b. Routing
 
Same shape as every other active service:
 
- `app/route-tables/page.tsx` — list at `/route-tables`, detail at `/route-tables?rt=rtb-…`, optional `?action=create | snippet`, optional `?vpc=vpc-…` filter on list.
- `app/internet-gateways/page.tsx` — list at `/internet-gateways`, detail at `/internet-gateways?igw=igw-…`, optional `?action=create | snippet`.
- `Suspense` boundary, `useSearchParams` round-trip via `router.replace`, exactly as in `app/vpc/page.tsx`.
 
### 5c. Detail-page layout
 
**Route table detail** is the centrepiece. Two stacked tables echoing the SG detail two-table pattern:
 
1. **Routes** — destination CIDR (mono), target (typed pill + linked ID), state, description, "api-only" pill, per-row delete on hover. "Add route" button on the section header.
2. **Associations** — subnet ID (linked back to `/vpc?vpc=…`), AZ, CIDR, "Disassociate" on hover. "Associate subnet" button on the section header.
 
Plus header (RT ID, name, "Main" badge if applicable, VPC link, actions: Refresh / SDK snippet / Delete), and a "Floci internals" strip at the bottom matching the existing pattern.
 
**IGW detail** is simpler. Header (IGW ID, name, "default" pill if applicable, attachment state, actions). An Attachments section with one row per attached VPC (one in practice, but the API returns an array) showing attachment state + "Detach" action. Tags. Floci-internals strip.
 
### 5d. Add Route dialog (the centrepiece UX)
 
Mirrors `add-rule-dialog.tsx`'s source-type tabs pattern:
 
- Destination CIDR field (always shown; validate with `lib/floci/cidr.ts` `parseIpv4Cidr` for format only — no overlap check, since AWS *does* let you write a 0.0.0.0/0 route inside any VPC).
- Target-type tabs at the top: `Internet gateway` (default), `Instance`, `Network interface`.
  - Each tab shows a different target picker dropdown driven by the relevant Describe call.
  - Deferred targets (NAT gateway, VPC peering, Egress-only IGW, Transit gateway) **are not in the dialog**. Per the user feedback on the prior PR: half-features are worse than no features.
- Description field (optional).
 
CIDR validation: format-only via existing helpers. Don't validate "is the target reachable" — Floci doesn't enforce, so the UI shouldn't pretend.
 
**"Make subnet public" inline hint** — when the user has just added a `0.0.0.0/0` route to an IGW target, the routes-section header shows a subtle peach-accented hint: *"This is the public-internet route. Associate this table to a subnet to make it public-facing — Floci stores the route; real AWS would enforce it."* Hint dismisses when the table also has an Associations entry, or via a small "Got it" close. No stepper; no animation. The project's restraint stays intact.
 
### 5e. Associate subnet flow
 
`AssociateRouteTable` requires `SubnetId` and `RouteTableId`. The picker dropdown shows subnets in the same VPC as the RT. If a subnet is already explicitly associated to *another* RT, Floci returns `Resource.AlreadyAssociated` — the UI maps that error to a clear hint with a one-click "Disassociate from <other-RT>" action to chain the calls. (Since `ReplaceRouteTableAssociation` isn't supported, this two-step is the only path.)
 
### 5f. Attach/Detach IGW flow
 
`Attach to VPC` opens a single dropdown of VPCs **that don't already have an IGW attached**. Client-side filter — Floci probably allows attaching a second, but real AWS doesn't, and we choose to match real AWS for IaC parity. If all VPCs already have an IGW attached, show an empty state pointing to "create a VPC first or detach an existing IGW".
 
Detach is a single-click action with confirmation (a small inline confirm; no modal). After detach the IGW remains and can be re-attached.
 
### 5g. Bundle weight
 
`@aws-sdk/client-ec2` is already in the bundle (current `/vpc` route's EC2 chunk: ~50 KB gz after VPC + SG + subnet CRUD). Adding RT + IGW commands will push it to ~70-80 KB gz. **Still under the 80 KB ceiling the original plan set; verify at the end of Phase 5.** No new package.
 
**Route-chunk gate (unchanged from previous features):** EC2 hooks import only from `app/<route>/` and `components/<route>/`. The shell components (Sidebar, TopBar, CommandPalette, Breadcrumb) **must not** import any EC2 hook directly — if a sidebar count badge is wanted for RT/IGW, it follows the same shim pattern the EC2 instance count uses (`lib/hooks/use-instance-count.ts`).
 
## 6. Component file map
 
```
app/
  route-tables/page.tsx              list + detail branch on ?rt=
  internet-gateways/page.tsx         list + detail branch on ?igw=
components/
  route-tables/
    rt-table.tsx                     list view — id, name, VPC, route count, association count, main badge
    rt-detail.tsx                    detail page — header, routes table, associations table, internals strip
    routes-table.tsx                 routes table — protocol/target pill, "api-only" badge, per-row delete
    associations-table.tsx           subnet associations — id, AZ, CIDR, disassociate
    create-rt-dialog.tsx             VPC picker + optional Name tag
    delete-rt-dialog.tsx             typed-id confirm; refuses on Main RT or RT with associations
    add-route-dialog.tsx             destination CIDR + target-type tabs (IGW/Instance/ENI) — centerpiece
    associate-subnet-dialog.tsx      subnet picker; handles AlreadyAssociated → chain disassoc
    make-public-hint.tsx             small dismissable hint when 0.0.0.0/0 → IGW route exists
  internet-gateways/
    igw-table.tsx                    list view — id, name, attached VPC, state
    igw-detail.tsx                   detail — header, attachments table, tags, internals strip
    create-igw-dialog.tsx            single-button confirm + optional Name tag
    delete-igw-dialog.tsx            typed-id confirm; refuses while attached
    attach-igw-dialog.tsx            VPC picker (filtered to "no IGW yet")
    detach-igw-confirm.tsx           inline confirm (not a modal — matches SQS purge-cooldown pattern density)
lib/
  aws/
    ec2.ts                           keep — single source of useEc2Client
    ec2-client.ts                    DELETE (consolidated in Phase 1)
  hooks/
    use-route-tables.ts              DescribeRouteTables (+ filter by vpc-id) + CreateRouteTable + DeleteRouteTable
    use-route-table-detail.ts        single RT by id with routes + associations parsed
    use-routes.ts                    CreateRoute / DeleteRoute mutations; invalidates rt-detail
    use-rt-associations.ts           AssociateRouteTable / DisassociateRouteTable
    use-internet-gateways.ts         Describe + Create + Delete + Attach + Detach
    use-internet-gateway-detail.ts   single IGW by id
    use-network-interfaces.ts        DescribeNetworkInterfaces — for the ENI route-target picker
                                     (filtered to ENIs in the parent VPC)
  services.ts                        ADD route-tables (Waypoints icon) + internet-gateways (Cable icon)
                                     under Networking, both active=true
  snippets/
    types.ts                         extend SnippetContext with rtId / igwId / routeDestination / routeTarget
    registry.ts                      five new topics × four langs (see §8)
  errors.ts                          add InvalidRouteTableID.NotFound, InvalidInternetGatewayID.NotFound,
                                     RouteAlreadyExists, InvalidRoute.NotFound, Resource.AlreadyAssociated,
                                     and refine DependencyViolation message
components/shell/
  service-icon.tsx                   ICON_MAP: route-tables→Waypoints, internet-gateways→Cable
  app-sidebar.tsx                    hrefForService extends with /route-tables and /internet-gateways
  breadcrumb.tsx                     /route-tables, /internet-gateways branches
  command-palette.tsx                same routing in hrefFor + go() and the Services CommandItem
components/vpc/
  vpc-detail.tsx                     ADD a "Internet gateway" row in Overview + "Route tables" link section
                                     (cross-reference back to the dedicated routes; no new dialogs here)
scripts/
  seed-networking.mjs                EXTEND with: one custom RT in the seeded "demo-app" VPC, one explicit
                                     route 0.0.0.0/0 → newly-created IGW, one subnet association
tests/
  routes-target.test.ts (new)        pure-function tests for the route-target parser if any non-trivial
                                     logic lands; otherwise auto-coverage from snippets.test.ts is enough
FLOCI_QUIRKS.md                      three new rows (see §11)
IDEAS.md                             drop: "Subnet write ops" (already shipped — leftover row, double-check)
                                     keep deferred: NAT gateways, VPC peering, route propagation, NACLs,
                                     subnet-row RT dropdown, ReplaceRouteTableAssociation upstream ask
CLAUDE.md                            update file map, hooks list, snippet count, "Next on the networking
                                     surface" section (delete the IGW/RT entries — they're now shipped)
README.md                            roadmap row marking RT + IGW shipped
docker-compose.yml                   no change (no new ports / env vars)
```
 
## 7. Reused primitives (no duplication)
 
| Pattern | Source |
|---|---|
| Suspense + `useSearchParams` list/detail | `app/vpc/page.tsx`, `app/security-groups/page.tsx` |
| Compact full-page detail header + sections | `components/vpc/vpc-detail.tsx`, `components/security-groups/sg-detail.tsx` |
| Themed `DropdownMenu + DropdownMenuRadioGroup` picker | `components/shell/topbar.tsx` (region), `components/security-groups/create-sg-dialog.tsx` (VPC) |
| Source-type / target-type tabs with conditional fields | `components/security-groups/add-rule-dialog.tsx` (radio tabs + per-tab body) |
| Destructive confirm dialog (typed-name) | `components/vpc/delete-subnet-dialog.tsx`, `components/security-groups/delete-sg-dialog.tsx` |
| Lazy-init useState + `key={String(open)}` for dialog reset | `components/vpc/create-subnet-dialog.tsx` (post-PR2 fix) — **this is the locked pattern, follow it** |
| Per-row action visible only on `group-hover/row` | `components/security-groups/sg-rule-table.tsx`, `components/vpc/vpc-detail.tsx` Subnets table |
| "api-only" enforcement pill with Shield icon + tooltip | `components/security-groups/sg-rule-table.tsx` `<ApiOnlyPill>` — **lift to `components/common/api-only-pill.tsx`** in Phase 4 so both SG rules and RT routes use the same component |
| Floci internals strip (warn-soft, bottom of detail) | `components/security-groups/sg-detail.tsx`, `components/vpc/vpc-detail.tsx` |
| SDK snippet dialog | `components/common/sdk-snippet-dialog.tsx` (existing API) |
| Recents push on detail mount | `lib/hooks/use-recents.ts` — **extend `ResourceKind` with `"rt"` and `"igw"`**, plus `recentMeta()` in command-palette |
| Floci-quirk error mapping | `lib/errors.ts` — extend with the five EC2 error codes in §9 |
| CIDR helpers for destination | `lib/floci/cidr.ts` `parseIpv4Cidr` (format check only — no containment / overlap for routes) |
 
## 8. Snippet registry — five new topics
 
Add to `lib/snippets/registry.ts`, each rendering across boto3 / js-v3 / java-v2 / cli. The propagation test in `tests/snippets.test.ts` auto-covers them; only add topic-specific tests if a topic does conditional rendering similar to the FIFO branching.
 
- `route-table-create` — `CreateRouteTable` with VpcId + optional Name tag
- `route-create` — `CreateRoute` with `0.0.0.0/0` → IGW as the headline example (the "make subnet public" recipe step)
- `route-table-associate` — `AssociateRouteTable` with RouteTableId + SubnetId
- `igw-create` — `CreateInternetGateway` (then `AttachInternetGateway` chained in the same snippet)
- `igw-attach` — `AttachInternetGateway` standalone
 
`SnippetContext` extension:
 
```ts
rtId?: string;
igwId?: string;
routeDestination?: string;  // defaults to "0.0.0.0/0"
routeTarget?: { kind: "igw" | "instance" | "eni"; id: string };
subnetId?: string;          // for associate-subnet snippet
```
 
RT detail's snippet dialog opens with `route-create` as the default topic, context pre-filled with the current RT id and (if there's an attached IGW in the parent VPC) the IGW id. IGW detail's snippet dialog opens with `igw-attach` as the default.
 
## 9. Error mapping additions
 
Extend `lib/errors.ts` `mapError()`:
 
- `InvalidRouteTableID.NotFound` → "Route table not found" + hint
- `InvalidInternetGatewayID.NotFound` → "Internet gateway not found" + hint
- `RouteAlreadyExists` → "Route already exists for this destination" + hint about edit/delete
- `InvalidRoute.NotFound` → "Route not found" + suggests refresh
- `Resource.AlreadyAssociated` → "Subnet is already associated to another route table" + the chain-call hint (the UI's Associate Subnet dialog catches this code specifically and offers the disassoc flow)
- Refine `DependencyViolation` message: append "Route tables refuse to delete while subnets are still associated. IGWs refuse to delete while attached to a VPC. Detach / disassociate first."
 
## 10. Phase breakdown
 
Phase gates per the working agreement — stop and show what was built before moving on.
 
| # | Phase | Deliverables | Est. turns |
|---|---|---|---|
| 0 | **This plan** | Plan file, clarifying questions answered, sign-off | 1 (current) |
| 1 | **Foundation + tech-debt cleanup** | (a) Consolidate `useEc2Client` (delete `lib/aws/ec2-client.ts`, redirect import); (b) `git rm yarn.lock` + gitignore; (c) `lib/services.ts` activates `route-tables` + `internet-gateways`; (d) sidebar / breadcrumb / command-palette routing wired; (e) icon registry; (f) empty route shells. Bundle-isolation check stays green. | 1 |
| 2 | **Internet Gateways** | `use-internet-gateways.ts`, `use-internet-gateway-detail.ts`. `igw-table.tsx`, `igw-detail.tsx`, `create-igw-dialog.tsx`, `delete-igw-dialog.tsx`, `attach-igw-dialog.tsx`, `detach-igw-confirm.tsx`. Floci-internals strip. | 2 |
| 3 | **Route Table list + read-only detail** | `use-route-tables.ts`, `use-route-table-detail.ts`. `rt-table.tsx`, `rt-detail.tsx`, `routes-table.tsx`, `associations-table.tsx` rendering with `api-only` pills (the pill component gets lifted to `components/common/api-only-pill.tsx` and the SG rule table updates to consume it). No mutations yet. | 2 |
| 4 | **Route Table mutations** | Create/Delete RT dialogs. `add-route-dialog.tsx` with target-type tabs (IGW first-class default + Instance + ENI). `associate-subnet-dialog.tsx` with the `AlreadyAssociated` chain. Per-row Delete on routes; per-row Disassociate on associations. `make-public-hint.tsx` surfaces when 0.0.0.0/0 → IGW exists. Recents push on RT + IGW detail mount; `ResourceKind` extended. | 2-3 |
| 5 | **Polish + docs** | Snippet topics (5 × 4 = 20 renderers). Error mapping additions. FLOCI_QUIRKS rows. `scripts/seed-networking.mjs` extension (1 custom RT + 1 IGW + 1 explicit 0/0 route + 1 subnet association). Cross-references on `vpc-detail.tsx` (Overview row for IGW; Route tables count link). README roadmap row. IDEAS.md cleanup. CLAUDE.md update (Next-Steps section — remove the IGW/RT entries; keep EC2-link-through pending the cleanup follow-ups). Final bundle check (target <80 KB gz on `/route-tables` and `/internet-gateways`). | 1-2 |
 
**Total: ~8-12 turns.** Conventional commits per meaningful unit (`feat(igw): …`, `feat(route-tables): …`, `fix(ec2): consolidate client wrapper`).
 
## 11. FLOCI_QUIRKS additions (planned)
 
Three new rows. Same headed format as existing ones.
 
1. **Route table routes are stored, not enforced.** Floci stores `CreateRoute` entries faithfully and returns them via `DescribeRouteTables`, but Docker bridge networking ignores them. The "make subnet public" recipe works in the UI exactly as in real AWS — but Floci-side, all subnets are equally reachable regardless of routes.
2. **Internet gateways are API metadata only.** No actual NAT or egress filtering. Attaching/detaching is bookkeeping. Real AWS would gate internet egress on an attached IGW + a routed table; Floci does neither.
3. **`ReplaceRouteTableAssociation` is missing.** Floci's documented API doesn't include it. The UI handles "move a subnet between RTs" as a two-step Disassociate-then-Associate flow with a chained mutation in `associate-subnet-dialog.tsx`. File upstream issue (link in row).
 
(Implementing developer: this is the API-surface / behavioral label split — use it consistently.)
 
## 12. IDEAS.md additions (for items deferred from this MVP)
 
- **NAT gateways** — own surface; needs `DescribeNatGateways` + `CreateNatGateway` etc. v0.4 candidate.
- **Egress-only IGW (IPv6)** — minor surface, v0.4.
- **VPC peering** — separate sidebar entry; needs `DescribeVpcPeeringConnections`.
- **Transit gateways** — heavier surface, v0.5+.
- **Network ACLs (NACLs)** — companion to SGs at the subnet level. v0.4.
- **Route propagation** — BGP-style automatic route advertisement from a VGW or TGW. Defer.
- **Subnet-row "Route table" dropdown** in `vpc-detail.tsx` — nice-to-have follow-up; lets you change association without leaving the VPC page. Lands once the Associations dialog is stable.
- **Upstream ask: `ReplaceRouteTableAssociation`** — would simplify the two-step move. File an issue.
 
## 13. Verification — end-to-end "make subnet public" recipe
 
After Phase 5, run this against a fresh Floci. Every step is a single UI action:
 
1. **Pre-flight**: `npm run typecheck && npm test && npm run build` — all green; routes added to the build output.
2. **Seed**: `npm run seed:networking` populates the demo dataset including one IGW attached to `vpc-default`, one custom RT in `demo-app` with a 0/0 route, and one subnet association.
3. **Smoke flow** (live, manual):
   - `npm run dev`, open `/vpc`
   - Create custom VPC `10.50.0.0/16` named `recipe-demo`.
   - Open the new VPC's detail. Create subnet `10.50.1.0/24` in `us-east-1a`.
   - Go to `/internet-gateways`. Create IGW. Attach to `recipe-demo` via the picker (which excludes VPCs that already have one).
   - Go to `/route-tables`. Create RT in `recipe-demo`.
   - Open the new RT. "Add route" → CIDR `0.0.0.0/0`, Target tab Internet gateway, pick the just-created IGW. Submit.
   - **Expect the "make subnet public" hint to surface** with copy referencing IGW + subnet associations.
   - "Associate subnet" → pick `10.50.1.0/24`. Toast confirms.
   - Open the SDK snippet dialog on the RT detail → `route-create` topic shows the exact `aws ec2 create-route --route-table-id rtb-… --destination-cidr-block 0.0.0.0/0 --gateway-id igw-…` with the live IDs.
4. **Negative-path smoke**:
   - Try to delete the IGW while attached → `DependencyViolation` mapped to the friendly hint.
   - Try to associate the same subnet to a *different* RT → `Resource.AlreadyAssociated` triggers the chain prompt; accept → previous association drops, new one lands.
   - Try to delete the Main RT of any VPC → button disabled with "Main — protected" pill.
5. **Bundle-isolation check**:
   - Build, then `grep -lF "DescribeRouteTablesCommand" out/_next/static/chunks/*.js` should only return chunks referenced by `route-tables.html` and `internet-gateways.html`. Dashboard, `/s3`, `/sqs` chunks stay clean.
   - Gzip-sum of the route-table + igw chunks combined ≤ 80 KB.
6. **CI**: green on push (lint / typecheck / test / build / image build).
 
## 14. Working agreement (restated for traceability)
 
- Phase gates with review pauses. No running ahead.
- Floci-vs-AWS divergences → `FLOCI_QUIRKS.md` with the **API-surface vs behavioral** label.
- shadcn primitives + locked design system. No new colour values. The peach accent stays brand-only.
- The "api-only" pill component is lifted to `components/common/api-only-pill.tsx` in Phase 3 — design unchanged, just shared. Flag this in the PR even though it's a no-op visual change.
- Conventional commits (`feat(igw): …`, `feat(route-tables): …`, `fix(ec2): consolidate client wrapper`, `chore: remove yarn.lock`).
- Out-of-scope items → `IDEAS.md`.
- Do not touch unrelated routes / components. The EC2 surface is xaleel's territory unless you need to flip the instance-detail link to RT (and that's a one-line change with a "Route table" cell — nice-to-have, not blocking).
- Phase 1 includes the Phase 1 tech-debt cleanup (§4). Do not stack new RT/IGW code on the duplicated client.
 
## 15. Settled vs still-open
 
**Settled by research / convention:**
- Sidebar layout = Option A (separate entries under Networking).
- Detail-page two-table pattern echoing SG.
- `ReplaceRouteTableAssociation` not supported → two-step disassoc-then-assoc chain in the UI.
- Per-route "api-only" pill, lifted to a shared component.
- Floci-internals strip on each detail page.
- Bundle-isolation rule unchanged from the previous feature.
 
**Resolved by clarifying questions (see end of planning session):**
- Add Route dialog target scope: `IGW` (default), `Instance`, `Network interface` — **all functional**. `NAT gateway`, `VPC peering`, `Egress-only IGW`, `Transit gateway` — **not in the dialog** at all (would be half-features).
- Subnet ↔ RT affordance placement: **inside RT detail's Associations table only** for MVP. Subnet-row RT dropdown deferred to IDEAS.md.
- Phase 1 cleanup scope: **both** the duplicate `useEc2Client` consolidation **and** `yarn.lock` removal land at the top of Phase 1. Keep `docs/ec2_plan.md` alone.
- "Make subnet public" hint UX: **subtle peach-accented banner** on the routes table when 0/0 → IGW route exists, dismissable. No stepper.
 
---
 
**This plan is ready for handoff. The implementing developer starts at Phase 1. Verify the merge state of dependencies listed in §3 before scaffolding.**