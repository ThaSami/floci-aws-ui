"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Cable,
  ChevronLeft,
  Info,
  Network,
  Plus,
  RefreshCw,
  Terminal,
  Trash2,
  Waypoints,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useVpcDetail } from "@/lib/hooks/use-vpc-detail";
import { useVpcs } from "@/lib/hooks/use-vpcs";
import { useInternetGateways } from "@/lib/hooks/use-internet-gateways";
import { useRouteTables } from "@/lib/hooks/use-route-tables";
import { useEndpoint } from "@/components/endpoint-provider";
import { DeleteVpcDialog } from "@/components/vpc/delete-vpc-dialog";
import { CreateSubnetDialog } from "@/components/vpc/create-subnet-dialog";
import {
  DeleteSubnetDialog,
  type DeleteSubnetTarget,
} from "@/components/vpc/delete-subnet-dialog";
import { SdkSnippetDialog } from "@/components/common/sdk-snippet-dialog";
import { pushRecent } from "@/lib/hooks/use-recents";
import { mapError } from "@/lib/errors";
import { cn } from "@/lib/utils";

export function VpcDetail({ vpcId }: { vpcId: string }) {
  const router = useRouter();
  const { displayEndpoint, region } = useEndpoint();
  const { data, isPending, isError, error, refetch, isFetching } = useVpcDetail(vpcId);
  const { data: allVpcs } = useVpcs();
  const [deleting, setDeleting] = useState(false);
  const [snippetOpen, setSnippetOpen] = useState(false);
  const [creatingSubnet, setCreatingSubnet] = useState(false);
  const [deletingSubnet, setDeletingSubnet] = useState<DeleteSubnetTarget | null>(null);

  useEffect(() => {
    if (data) pushRecent("vpc", data.id, data.name);
  }, [data]);

  const { data: igwData } = useInternetGateways(vpcId);
  const { data: rtData } = useRouteTables(vpcId);

  const row = allVpcs?.find((v) => v.id === vpcId);

  return (
    <>
      <div className="pb-3">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => router.push("/vpc")}
          className="text-[color:var(--text-muted)]"
        >
          <ChevronLeft className="size-3.5" />
          All VPCs
        </Button>
      </div>
      <header className="flex items-start gap-4 pb-3">
        <div className="flex-1 min-w-0">
          <h1 className="flex flex-wrap items-center gap-2.5 text-[22px] font-semibold tracking-[-0.015em] text-[color:var(--text)]">
            <Network className="size-5 text-[color:var(--accent)]" />
            <span className="font-mono text-[18px] leading-[1.2]">{vpcId}</span>
            {data?.name && (
              <span className="rounded-[4px] border border-[color:var(--border-soft)] bg-[color:var(--surface)] px-1.5 py-0.5 text-[12px] text-[color:var(--text-1)]">
                {data.name}
              </span>
            )}
            {data?.isDefault && (
              <span className="inline-flex items-center rounded-[4px] border border-[color:var(--accent-soft-border)] bg-[color:var(--accent-soft)] px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.04em] text-[color:var(--accent-text)]">
                default
              </span>
            )}
          </h1>
          <p className="mt-1 max-w-[60ch] break-all text-[12.5px] text-[color:var(--text-muted)]">
            <span className="font-mono text-[color:var(--text-1)]">{displayEndpoint}</span> ·
            tenancy {data?.tenancy ?? "default"}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <Button
            variant="ghost"
            size="icon"
            aria-label="Refresh"
            onClick={() => void refetch()}
            disabled={isFetching}
          >
            <RefreshCw className={"size-3.5" + (isFetching ? " animate-spin" : "")} />
          </Button>
          <Button variant="ghost" onClick={() => setSnippetOpen(true)}>
            <Terminal className="size-3.5" />
            SDK snippet
          </Button>
          <Button
            variant="ghost"
            disabled={!row || row.isDefault}
            onClick={() => setDeleting(true)}
            className="text-[color:var(--err)] disabled:text-[color:var(--text-muted)]"
          >
            <Trash2 className="size-3.5" />
            {row?.isDefault ? "Default — protected" : "Delete"}
          </Button>
        </div>
      </header>

      {isPending ? (
        <DetailSkeleton />
      ) : isError ? (
        <ErrorBlock error={error} onRetry={() => void refetch()} />
      ) : !data ? (
        <ErrorBlock error={new Error("Not found")} onRetry={() => void refetch()} />
      ) : (
        <div className="flex flex-col gap-5">
          <Overview detail={data} />
          <SubnetsTable
            vpcId={data.id}
            subnets={data.subnets}
            onAdd={() => setCreatingSubnet(true)}
            onDelete={(s) =>
              setDeletingSubnet({
                id: s.id,
                cidr: s.cidr,
                vpcId: data.id,
                name: s.name,
              })
            }
          />
          <VpcCrossRefs vpcId={data.id} igws={igwData} routeTables={rtData} />
          <TagsSection tags={data.tags} />
          <FlociInternalsStrip />
        </div>
      )}

      <DeleteVpcDialog
        vpc={deleting && row ? row : null}
        onOpenChange={(open) => {
          if (!open) setDeleting(false);
          if (!open) router.push("/vpc");
        }}
      />
      {data && (
        <CreateSubnetDialog
          open={creatingSubnet}
          onOpenChange={setCreatingSubnet}
          vpcId={data.id}
          parentCidr={data.cidr}
          existingSubnetCidrs={data.subnets.map((s) => s.cidr)}
        />
      )}
      <DeleteSubnetDialog
        subnet={deletingSubnet}
        onOpenChange={(open) => !open && setDeletingSubnet(null)}
      />
      <SdkSnippetDialog
        open={snippetOpen}
        onOpenChange={setSnippetOpen}
        topicIds={["vpc-list", "vpc-create", "subnet-create"]}
        defaultTopicId="vpc-list"
        context={{
          endpoint: displayEndpoint,
          region,
          vpcId: data?.id,
          cidr: data?.cidr,
          availabilityZone: data?.subnets[0]?.availabilityZone,
        }}
      />
    </>
  );
}

function Overview({ detail }: { detail: NonNullable<ReturnType<typeof useVpcDetail>["data"]> }) {
  const rows: Array<[string, React.ReactNode]> = [
    ["IPv4 CIDR", <span key="c" className="font-mono">{detail.cidr}</span>],
    [
      "State",
      <span
        key="s"
        className={cn(
          "inline-flex items-center gap-1 rounded-[4px] border px-1.5 py-0.5 text-[10.5px] font-semibold uppercase tracking-[0.04em]",
          detail.state === "available"
            ? "border-[color:var(--ok-soft-border)] bg-[color:var(--ok-soft)] text-[color:color-mix(in_oklab,var(--ok)_55%,var(--text))]"
            : "border-[color:var(--border-soft)] bg-[color:var(--surface-3)] text-[color:var(--text-muted)]",
        )}
      >
        <span
          className={cn(
            "size-1.5 rounded-full",
            detail.state === "available"
              ? "bg-[color:var(--ok)]"
              : "bg-[color:var(--text-faint)]",
          )}
        />
        {detail.state || "unknown"}
      </span>,
    ],
    ["Tenancy", <span key="t" className="font-mono">{detail.tenancy}</span>],
    ["DHCP options", detail.dhcpOptionsId ? <span key="d" className="font-mono">{detail.dhcpOptionsId}</span> : "—"],
    ["Default VPC", detail.isDefault ? "Yes" : "No"],
  ];
  return (
    <section>
      <SectionHeader title="Overview" />
      <div className="overflow-hidden rounded-[12px] border border-[color:var(--border-soft)] bg-[color:var(--surface)] shadow-[var(--shadow-1)]">
        <dl className="grid grid-cols-2 sm:grid-cols-5">
          {rows.map(([label, value]) => (
            <div
              key={label}
              className="flex flex-col gap-1 border-r border-b border-[color:var(--border-soft)] px-4 py-3 last:border-r-0 sm:last:border-b-0"
            >
              <dt className="text-[10.5px] font-medium uppercase tracking-[0.04em] text-[color:var(--text-muted)]">
                {label}
              </dt>
              <dd className="text-[13px] text-[color:var(--text)]">{value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

function SubnetsTable({
  vpcId,
  subnets,
  onAdd,
  onDelete,
}: {
  vpcId: string;
  subnets: NonNullable<ReturnType<typeof useVpcDetail>["data"]>["subnets"];
  onAdd: () => void;
  onDelete: (
    s: NonNullable<ReturnType<typeof useVpcDetail>["data"]>["subnets"][number],
  ) => void;
}) {
  return (
    <section>
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <div className="flex items-baseline gap-2">
          <h2 className="text-[14px] font-semibold tracking-[-0.01em] text-[color:var(--text)]">
            Subnets
          </h2>
          <span className="text-[11.5px] text-[color:var(--text-muted)] tabular-nums">
            {subnets.length}
          </span>
        </div>
        <Button variant="ghost" size="sm" onClick={onAdd}>
          <Plus className="size-3.5" />
          Create subnet
        </Button>
      </div>
      <div className="overflow-hidden rounded-[12px] border border-[color:var(--border-soft)] bg-[color:var(--surface)] shadow-[var(--shadow-1)]">
        {subnets.length === 0 ? (
          <div className="px-[var(--row-pad-x)] py-8 text-center text-[13px] text-[color:var(--text-muted)]">
            No subnets in this VPC yet.{" "}
            <button
              type="button"
              onClick={onAdd}
              className="text-[color:var(--accent-text)] hover:underline"
            >
              Create your first subnet
            </button>{" "}
            inside <span className="font-mono text-[color:var(--text-1)]">{vpcId}</span>.
          </div>
        ) : (
          <table className="w-full border-collapse">
            <thead>
              <tr>
                <Th>Subnet ID</Th>
                <Th>AZ</Th>
                <Th>CIDR</Th>
                <Th align="right">Free IPs</Th>
                <Th>Public IP</Th>
                <th className="border-b border-[color:var(--border-soft)] bg-[color:var(--surface-2)]" />
              </tr>
            </thead>
            <tbody>
              {subnets.map((s) => (
                <tr
                  key={s.id}
                  className="group/row border-b border-[color:var(--border-soft)] transition-colors last:border-b-0 hover:bg-[color:var(--surface-2)]"
                  style={{ height: "var(--row-h)" }}
                >
                  <td className="px-[var(--row-pad-x)] font-mono text-[12.5px] text-[color:var(--text)]">
                    {s.id}
                    {s.name && (
                      <span className="ml-2 text-[12px] text-[color:var(--text-muted)] font-sans">
                        {s.name}
                      </span>
                    )}
                  </td>
                  <td className="px-[var(--row-pad-x)] font-mono text-[12.5px] text-[color:var(--text-muted)]">
                    {s.availabilityZone}
                  </td>
                  <td className="px-[var(--row-pad-x)] font-mono text-[12.5px] text-[color:var(--text-muted)]">
                    {s.cidr}
                  </td>
                  <td className="px-[var(--row-pad-x)] text-right font-mono text-[12.5px] tabular-nums text-[color:var(--text-muted)]">
                    {s.availableIpCount}
                  </td>
                  <td className="px-[var(--row-pad-x)] text-[12.5px] text-[color:var(--text-muted)]">
                    {s.mapPublicIpOnLaunch ? "Auto-assign" : "Off"}
                  </td>
                  <td className="px-2.5 text-right">
                    <span className="inline-flex translate-x-1 items-center opacity-0 transition-all group-hover/row:translate-x-0 group-hover/row:opacity-100">
                      <Tooltip>
                        <TooltipTrigger
                          render={
                            <Button
                              variant="ghost"
                              size="icon-sm"
                              aria-label="Delete subnet"
                              onClick={() => onDelete(s)}
                              className="text-[color:var(--err)]"
                            >
                              <Trash2 className="size-3.5" />
                            </Button>
                          }
                        />
                        <TooltipContent side="top">Delete subnet</TooltipContent>
                      </Tooltip>
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </section>
  );
}

function Th({
  children,
  align = "left",
}: {
  children: React.ReactNode;
  align?: "left" | "right";
}) {
  return (
    <th
      className={cn(
        "border-b border-[color:var(--border-soft)] bg-[color:var(--surface-2)] px-[var(--row-pad-x)] py-2.5 text-[11px] font-medium uppercase tracking-[0.04em] text-[color:var(--text-muted)]",
        align === "right" ? "text-right" : "text-left",
      )}
    >
      {children}
    </th>
  );
}

function TagsSection({ tags }: { tags: Record<string, string> }) {
  const entries = Object.entries(tags);
  if (entries.length === 0) return null;
  return (
    <section>
      <SectionHeader title="Tags" count={entries.length} />
      <div className="flex flex-wrap gap-1.5">
        {entries.map(([k, v]) => (
          <span
            key={k}
            className="inline-flex items-center gap-1.5 rounded-[6px] border border-[color:var(--border-soft)] bg-[color:var(--surface)] px-2 py-1 text-[11.5px]"
          >
            <span className="text-[color:var(--text-muted)]">{k}</span>
            <span className="font-mono text-[color:var(--text)]">{v || "—"}</span>
          </span>
        ))}
      </div>
    </section>
  );
}

function FlociInternalsStrip() {
  return (
    <Link
      href="https://floci.io/floci/services/ec2/"
      target="_blank"
      rel="noopener noreferrer"
      className="group flex items-start gap-3 rounded-[12px] border border-dashed border-[color:var(--border-soft)] bg-[color:var(--bg-sunken)] p-3.5 text-[12px] text-[color:var(--text-muted)] transition-colors hover:border-[color:var(--border)] hover:bg-[color:var(--surface)]"
    >
      <Info className="mt-0.5 size-3.5 shrink-0 text-[color:var(--text-faint)]" aria-hidden />
      <span>
        Floci stores VPCs, subnets, and route tables as API metadata only. Container
        networking is handled by Docker&apos;s default bridge — VPC routing rules are not
        enforced.{" "}
        <span className="text-[color:var(--text-1)] group-hover:text-[color:var(--accent-text)]">
          Floci docs →
        </span>
      </span>
    </Link>
  );
}

function SectionHeader({ title, count }: { title: string; count?: number }) {
  return (
    <div className="mb-2.5 flex items-baseline gap-2">
      <h2 className="text-[14px] font-semibold tracking-[-0.01em] text-[color:var(--text)]">
        {title}
      </h2>
      {typeof count === "number" && (
        <span className="text-[11.5px] text-[color:var(--text-muted)] tabular-nums">{count}</span>
      )}
    </div>
  );
}

function DetailSkeleton() {
  return (
    <div className="flex flex-col gap-5">
      <Skeleton className="h-24 w-full" />
      <Skeleton className="h-44 w-full" />
    </div>
  );
}

function ErrorBlock({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  const view = mapError(error);
  return (
    <div className="flex flex-col items-start gap-3 rounded-[12px] border border-[color:color-mix(in_oklab,var(--err)_25%,var(--border))] bg-[color:var(--err-soft)] p-5">
      <div className="flex items-start gap-3">
        <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-[color:var(--surface)] text-[color:var(--err)]">
          <AlertCircle className="size-4" />
        </span>
        <div>
          <h2 className="text-[14px] font-semibold text-[color:var(--text)]">{view.title}</h2>
          <p className="mt-1 text-[12.5px] text-[color:var(--text-1)]">{view.description}</p>
          {view.hint && (
            <p className="mt-2 text-[11.5px] leading-[1.5] text-[color:var(--text-muted)]">
              {view.hint}
            </p>
          )}
        </div>
      </div>
      <Button variant="outline" size="sm" onClick={onRetry}>
        <RefreshCw className="size-3.5" />
        Try again
      </Button>
    </div>
  );
}

function VpcCrossRefs({
  vpcId,
  igws,
  routeTables,
}: {
  vpcId: string;
  igws?: import("@/lib/hooks/use-internet-gateways").IgwRow[];
  routeTables?: import("@/lib/hooks/use-route-tables").RtRow[];
}) {
  const igwList = igws ?? [];
  const rtList = routeTables ?? [];
  return (
    <>
      {/* Internet gateway cross-ref */}
      <section>
        <SectionHeader title="Internet Gateway" />
        <div className="overflow-hidden rounded-[12px] border border-[color:var(--border-soft)] bg-[color:var(--surface)] shadow-[var(--shadow-1)]">
          {igwList.length === 0 ? (
            <div className="flex items-center justify-center py-6 text-[13px] text-[color:var(--text-muted)]">
              No IGW attached —{" "}
              <Link
                href="/internet-gateways?action=create"
                className="ml-1 text-[color:var(--accent-text)] hover:underline"
              >
                create one
              </Link>
            </div>
          ) : (
            <table className="w-full border-collapse text-[13px]">
              <thead>
                <tr>
                  <th className="border-b border-[color:var(--border-soft)] bg-[color:var(--surface-2)] px-[var(--row-pad-x)] py-2.5 text-left text-[11px] font-medium uppercase tracking-[0.04em] text-[color:var(--text-muted)]">
                    ID
                  </th>
                  <th className="border-b border-[color:var(--border-soft)] bg-[color:var(--surface-2)] px-[var(--row-pad-x)] py-2.5 text-left text-[11px] font-medium uppercase tracking-[0.04em] text-[color:var(--text-muted)]">
                    Name
                  </th>
                  <th className="border-b border-[color:var(--border-soft)] bg-[color:var(--surface-2)] px-[var(--row-pad-x)] py-2.5 text-left text-[11px] font-medium uppercase tracking-[0.04em] text-[color:var(--text-muted)]">
                    State
                  </th>
                </tr>
              </thead>
              <tbody>
                {igwList.map((igw) => (
                  <tr
                    key={igw.id}
                    className="border-b border-[color:var(--border-soft)] last:border-b-0 hover:bg-[color:var(--surface-2)]"
                    style={{ height: "var(--row-h)" }}
                  >
                    <td className="px-[var(--row-pad-x)]">
                      <Link
                        href={`/internet-gateways?igw=${encodeURIComponent(igw.id)}`}
                        className="inline-flex items-center gap-1.5 font-mono text-[12.5px] text-[color:var(--accent-text)] hover:underline"
                      >
                        <Cable className="size-3.5" />
                        {igw.id}
                      </Link>
                    </td>
                    <td className="px-[var(--row-pad-x)] text-[color:var(--text-1)]">
                      {igw.name ?? "\u2014"}
                    </td>
                    <td className="px-[var(--row-pad-x)] text-[color:var(--text-muted)]">
                      {igw.state}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>
      {/* Route tables cross-ref */}
      <section>
        <SectionHeader title="Route Tables" count={rtList.length} />
        <div className="overflow-hidden rounded-[12px] border border-[color:var(--border-soft)] bg-[color:var(--surface)] shadow-[var(--shadow-1)]">
          {rtList.length === 0 ? (
            <div className="flex items-center justify-center py-6 text-[13px] text-[color:var(--text-muted)]">
              No route tables (provision the default VPC first)
            </div>
          ) : (
            <table className="w-full border-collapse text-[13px]">
              <thead>
                <tr>
                  <th className="border-b border-[color:var(--border-soft)] bg-[color:var(--surface-2)] px-[var(--row-pad-x)] py-2.5 text-left text-[11px] font-medium uppercase tracking-[0.04em] text-[color:var(--text-muted)]">
                    ID
                  </th>
                  <th className="border-b border-[color:var(--border-soft)] bg-[color:var(--surface-2)] px-[var(--row-pad-x)] py-2.5 text-left text-[11px] font-medium uppercase tracking-[0.04em] text-[color:var(--text-muted)]">
                    Type
                  </th>
                  <th className="border-b border-[color:var(--border-soft)] bg-[color:var(--surface-2)] px-[var(--row-pad-x)] py-2.5 text-left text-[11px] font-medium uppercase tracking-[0.04em] text-[color:var(--text-muted)]">
                    Routes
                  </th>
                  <th className="border-b border-[color:var(--border-soft)] bg-[color:var(--surface-2)] px-[var(--row-pad-x)] py-2.5 text-left text-[11px] font-medium uppercase tracking-[0.04em] text-[color:var(--text-muted)]">
                    Associations
                  </th>
                </tr>
              </thead>
              <tbody>
                {rtList.map((rt) => (
                  <tr
                    key={rt.id}
                    className="border-b border-[color:var(--border-soft)] last:border-b-0 hover:bg-[color:var(--surface-2)]"
                    style={{ height: "var(--row-h)" }}
                  >
                    <td className="px-[var(--row-pad-x)]">
                      <Link
                        href={`/route-tables?rt=${encodeURIComponent(rt.id)}`}
                        className="inline-flex items-center gap-1.5 font-mono text-[12.5px] text-[color:var(--accent-text)] hover:underline"
                      >
                        <Waypoints className="size-3.5" />
                        {rt.id}
                      </Link>
                      {rt.isMain && (
                        <span className="ml-1.5 inline-flex items-center rounded-[4px] border border-[color:var(--accent-soft-border)] bg-[color:var(--accent-soft)] px-1 py-0.5 text-[10px] font-semibold uppercase tracking-[0.04em] text-[color:var(--accent-text)]">
                          Main
                        </span>
                      )}
                    </td>
                    <td className="px-[var(--row-pad-x)] text-[color:var(--text-muted)]">
                      {rt.isMain ? "Main" : "Custom"}
                    </td>
                    <td className="px-[var(--row-pad-x)] text-[color:var(--text-muted)] tabular-nums">
                      {rt.routeCount}
                    </td>
                    <td className="px-[var(--row-pad-x)] text-[color:var(--text-muted)] tabular-nums">
                      {rt.associationCount}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>
    </>
  );
}
