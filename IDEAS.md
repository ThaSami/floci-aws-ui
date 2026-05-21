# IDEAS

Holding pen for things that come up while building but don't belong in the
current scope. Anything here is fair game to pick up — open an issue and
link to the row.

Format: one row per idea. Keep the **why** terse, the **shape** suggestive
rather than prescriptive.

| Idea | Why | Rough shape |
|---|---|---|
| Bespoke AWS-style SVG mark set | Lucide generics get us 90 % there but the service identity is still hidden behind icon reuse. Distinct marks would be the single biggest visual upgrade. | One SVG per active service (S3, SQS first), kept in `components/shell/service-icon.tsx`, mapped by slug. |
| Live thumbs-up counts on coming-soon pages | Vote buttons currently log to localStorage. Reading public Discussions thumbs-up counts would turn "vote" into actual signal we (and Floci maintainers) can read. | GitHub Discussions API, polled once per page mount, cached for 1 h. |
| Direct-to-Floci mode | The bundled nginx proxy works against any Floci version. Once PR #849 lands and propagates, the UI could optionally talk to Floci directly so the SPA can be hosted anywhere (Vercel, Pages, internal CDN). | Toggle in settings → swaps the SDK `endpoint` from `/_floci/aws` to `displayEndpoint`. CORS hint surfaces on error. |
| `/_floci/version` endpoint upstream | The connection status pill has no version to display. Filing upstream lets us drop the "(version unknown)" wart. | Floci PR adding `GET /_floci/version` returning `{version,build,commit}`. |
| Lambda surface (Compute group) | First coming-soon → active candidate. Floci runs handlers in Docker; the visual hook is a function list + invocation history. | `app/lambda/page.tsx` mirroring `/sqs` layout: list + detail with invocation log. |
| DynamoDB surface (Database group) | Table browser with item count, partition key inspection, scan/query. | `app/dynamodb/page.tsx`, table-then-items pattern similar to S3 buckets-then-objects. |
| Step Functions visualizer | The big "wow" demo — state-machine diagram of a definition + per-execution timeline. Heavy but high-leverage if Lambda lands. | Mermaid or custom SVG render of `definition` JSON; execution timeline as horizontal swimlanes. |
| SDK snippet — Go SDK v2 | We ship boto3 / JS v3 / Java v2 / CLI. Go is the obvious next-most-asked-for among Floci users. | Add `"go-v2"` to `Language` in `lib/snippets/types.ts`, register renderers per topic. |
| In-page SQS message replay | One-click "replay this DLQ message back to its original queue" without firing the full redrive task — useful for spot-checking a fix. | Action on `message-card.tsx` when the message is on a queue with `isDlq=true`. |
| S3 versioning UI | Real S3 ships versioning. Floci supports it; the UI doesn't surface versions yet. | Per-object "Versions" tab in the detail sheet. List + restore + permanent-delete. |
| Resource search across services | ⌘K already lists services; extending it to resource-level (object keys, queue names, ARNs) makes the palette the fastest way around. | `lib/hooks/use-resource-index.ts` populates from active services on visit; debounced index. |
| Theme-aware screencast embeds in README | The README currently lists features; a 10-second loop showing the bucket→object→presign flow would sell it harder. | One GIF per active service, hosted in `docs/screencasts/`, linked from README. |
| Dark-mode-first OG image | Project page on GitHub needs a banner. The Floci UI dashboard with the peach accent on midnight navy is the obvious shot. | One PNG in `docs/og.png`, set via `<meta property="og:image">` once we have it. |
| Bulk select primitive for tables | Object table, queue table, and SG rule tables would all benefit from checkbox-column + action-bar. Pioneer it once, apply to all three. | Generic `<TableSelection>` primitive in `components/common/`. Per-table opt-in. Built when one consumer has a strong-enough need. |
| Clickable instance IDs in SG "Used by" | The panel reads `DescribeInstances` directly today. When the EC2 routes ship (parallel branch), the instance IDs become links to `/ec2?instance=…`. | Drop-in change to `components/security-groups/used-by-panel.tsx` — swap the `<span>` for a `<Link>` once the EC2 surface exists. |
| SG prefix-list (PL) source support | The Add Rule dialog ships CIDR + SG only. Floci supports `PrefixListId` (managed and custom), real AWS does too. | Third tab on the source-type radio; calls `DescribeManagedPrefixLists` for the dropdown. |
| "Test connectivity" affordance on SG rules | An ergonomic shortcut for "does this rule let traffic from X reach Y?" Defer until the EC2 surface exists so the picker has meaningful targets. | Action on each rule row → opens a "test from instance / CIDR" dialog. Floci can't enforce anything but can answer "matches what rule?" — useful for human inspection. |
| VPC peering / TGW visualizer | Once `/vpc` has CRUD, the next step is the relationships: who peers with whom, which TGW routes connect them. Visual hook is the obvious win. | New tab on `/vpc?vpc=…` detail page. SVG node-edge diagram. v0.4+. |
| Route table editor | Shipped as `/route-tables` — separate page with full CRUD, Add Route dialog, Associate Subnet flow, make-public hint. | `components/route-tables/` — full feature shipped in v0.3. |
| NAT gateways | Own surface; needs `DescribeNatGateways` + `CreateNatGateway`. v0.4 candidate. | New sidebar entry under Networking. |
| Egress-only IGW (IPv6) | Minor surface, v0.4. | Same. |
| VPC peering | Separate sidebar entry; needs `DescribeVpcPeeringConnections`. | Same. |
| Transit gateways | Heavier surface, v0.5+. | Same. |
| Network ACLs (NACLs) | Companion to SGs at the subnet level. v0.4. | Same. |
| Route propagation | BGP-style automatic route advertisement from a VGW or TGW. Defer. | Same. |
| Subnet-row RT dropdown | Nice-to-have follow-up; lets you change association without leaving the VPC page. Lands once the Associations dialog is stable. | `components/vpc/vpc-detail.tsx` — per-subnet "Route table" cell with click-to-change. |
| Upstream ask: `ReplaceRouteTableAssociation` | Would simplify the two-step move. File an issue. | [floci-io/floci#TBD](https://github.com/floci-io/floci/issues) |
