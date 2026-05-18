"use client";

import { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ChevronLeft,
  Info,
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
import { useRouteTableDetail } from "@/lib/hooks/use-route-table-detail";
import { useDeleteRouteTable } from "@/lib/hooks/use-route-tables";
import {
  useCreateRoute,
  useDeleteRoute,
  useAssociateRouteTable,
  useDisassociateRouteTable,
} from "@/lib/hooks/use-rt-mutations";
import { useEndpoint } from "@/components/endpoint-provider";
import { SdkSnippetDialog } from "@/components/common/sdk-snippet-dialog";
import { DeleteRtDialog } from "@/components/route-tables/delete-rt-dialog";
import { AddRouteDialog } from "@/components/route-tables/add-route-dialog";
import { AssociateSubnetDialog } from "@/components/route-tables/associate-subnet-dialog";
import { MakePublicHint } from "@/components/route-tables/make-public-hint";
import { RoutesTable } from "@/components/route-tables/routes-table";
import { AssociationsTable } from "@/components/route-tables/associations-table";
import { pushRecent } from "@/lib/hooks/use-recents";
import { mapError, toastError } from "@/lib/errors";
import { toast } from "sonner";

export function RtDetail({ rtId }: { rtId: string }) {
  const router = useRouter();
  const { displayEndpoint, region } = useEndpoint();
  const { data, isPending, isError, error, refetch, isFetching } = useRouteTableDetail(rtId);
  const deleteRtMut = useDeleteRouteTable();
  const deleteRouteMut = useDeleteRoute();
  const disassocMut = useDisassociateRouteTable();

  const [deleting, setDeleting] = useState(false);
  const [snippetOpen, setSnippetOpen] = useState(false);
  const [addingRoute, setAddingRoute] = useState(false);
  const [associatingSubnet, setAssociatingSubnet] = useState(false);
  const [hintDismissed, setHintDismissed] = useState(false);

  // Detect "make subnet public" hint condition
  const hasPublicRoute = useMemo(() => {
    if (!data) return false;
    return data.routes.some(
      (r) => r.destinationCidr === "0.0.0.0/0" && r.targetKind === "igw",
    );
  }, [data]);

  const hasAssociation = useMemo(() => {
    if (!data) return false;
    return data.associations.some((a) => !a.isMain);
  }, [data]);

  useEffect(() => {
    if (data) pushRecent("rt", data.id, data.name);
  }, [data]);

  const handleDeleteRoute = (route: { destinationCidr: string; targetId: string }) => {
    deleteRouteMut.mutate(
      { routeTableId: rtId, destinationCidr: route.destinationCidr },
      {
        onSuccess: () => {
          toast.success("Route deleted", {
            description: `${route.destinationCidr} → ${route.targetId}`,
          });
        },
        onError: (err) => toastError(err),
      },
    );
  };

  const handleDisassociate = (assoc: { id: string; subnetId: string; isMain: boolean }) => {
    disassocMut.mutate(
      { associationId: assoc.id },
      {
        onSuccess: () => {
          toast.success("Subnet disassociated", {
            description: `${assoc.subnetId} unlinked from ${rtId}`,
          });
        },
        onError: (err) => toastError(err),
      },
    );
  };

  return (
    <>
      <div className="pb-3">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => router.push("/route-tables")}
          className="text-[color:var(--text-muted)]"
        >
          <ChevronLeft className="size-3.5" />
          All Route Tables
        </Button>
      </div>
      <header className="flex items-start gap-4 pb-3">
        <div className="flex-1 min-w-0">
          <h1 className="flex flex-wrap items-center gap-2.5 text-[22px] font-semibold tracking-[-0.015em] text-[color:var(--text)]">
            <Waypoints className="size-5 text-[color:var(--accent)]" />
            <span className="font-mono text-[18px] leading-[1.2]">{rtId}</span>
            {data?.name && (
              <span className="rounded-[4px] border border-[color:var(--border-soft)] bg-[color:var(--surface)] px-1.5 py-0.5 text-[12px] text-[color:var(--text-1)]">
                {data.name}
              </span>
            )}
            {data?.isMain && (
              <span className="inline-flex items-center rounded-[4px] border border-[color:var(--accent-soft-border)] bg-[color:var(--accent-soft)] px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.04em] text-[color:var(--accent-text)]">
                Main
              </span>
            )}
          </h1>
        </div>
        <div className="flex items-center gap-2">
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
            disabled={data?.isMain}
            onClick={() => setDeleting(true)}
            className="text-[color:var(--err)] disabled:text-[color:var(--text-muted)]"
          >
            <Trash2 className="size-3.5" />
            {data?.isMain ? "Main — protected" : "Delete"}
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
        <div className="flex flex-col gap-6">
          <Overview detail={data} />
          <section>
            <div className="mb-2.5 flex items-center justify-between gap-2">
              <SectionHeader title="Routes" />
              <Button size="sm" variant="ghost" onClick={() => setAddingRoute(true)}>
                <Plus className="size-3.5" />
                Add route
              </Button>
            </div>
            {hasPublicRoute && !hasAssociation && !hintDismissed && (
              <div className="mb-2">
                <MakePublicHint onDismiss={() => setHintDismissed(true)} />
              </div>
            )}
            <RoutesTable
              routes={data.routes}
              onDeleteRoute={handleDeleteRoute}
            />
          </section>
          <section>
            <div className="mb-2.5 flex items-center justify-between gap-2">
              <SectionHeader title="Subnet Associations" />
              <Button size="sm" variant="ghost" onClick={() => setAssociatingSubnet(true)}>
                <Plus className="size-3.5" />
                Associate subnet
              </Button>
            </div>
            <AssociationsTable
              associations={data.associations}
              onDisassociate={handleDisassociate}
            />
          </section>
          <TagsSection tags={data.tags} />
          <FlociInternalsStrip />
        </div>
      )}

      <DeleteRtDialog
        rt={deleting && data ? { id: data.id, name: data.name, vpcId: data.vpcId, isMain: data.isMain, routeCount: data.routes.length, associationCount: data.associations.length, tags: data.tags } : null}
        onOpenChange={(open) => {
          if (!open) setDeleting(false);
          if (!open) router.push("/route-tables");
        }}
      />
      {data && (
        <AddRouteDialog
          routeTableId={data.id}
          vpcId={data.vpcId}
          open={addingRoute}
          onOpenChange={setAddingRoute}
        />
      )}
      {data && (
        <AssociateSubnetDialog
          routeTableId={data.id}
          vpcId={data.vpcId}
          currentAssociations={data.associations}
          open={associatingSubnet}
          onOpenChange={setAssociatingSubnet}
        />
      )}
      {data && (
        <SdkSnippetDialog
          open={snippetOpen}
          onOpenChange={setSnippetOpen}
          topicIds={["route-table-create", "route-create", "route-table-associate"]}
          defaultTopicId="route-create"
          context={{
            endpoint: displayEndpoint,
            region,
            rtId: data.id,
            vpcId: data.vpcId,
          }}
        />
      )}
    </>
  );
}

function Overview({ detail }: { detail: NonNullable<ReturnType<typeof useRouteTableDetail>["data"]> }) {
  const rows: Array<[string, React.ReactNode]> = [
    ["ID", <span key="id" className="font-mono">{detail.id}</span>],
    ["VPC", <Link key="vpc" href={`/vpc?vpc=${encodeURIComponent(detail.vpcId)}`} className="font-mono text-[12.5px] text-[color:var(--accent-text)] hover:underline">{detail.vpcId}</Link>],
    ["Type", detail.isMain ? "Main" : "Custom"],
    ["Routes", String(detail.routes.length)],
    ["Associations", String(detail.associations.filter((a) => !a.isMain).length)],
  ];
  return (
    <section>
      <SectionHeader title="Overview" />
      <div className="overflow-hidden rounded-[12px] border border-[color:var(--border-soft)] bg-[color:var(--surface)] shadow-[var(--shadow-1)]">
        <dl className="grid grid-cols-2 sm:grid-cols-5">
          {rows.map(([label, value]) => (
            <div
              key={label as string}
              className="border-b border-r border-[color:var(--border-soft)] px-4 py-3 last:border-r-0"
            >
              <dt className="text-[10.5px] font-medium uppercase tracking-[0.04em] text-[color:var(--text-muted)]">
                {label as string}
              </dt>
              <dd className="mt-1 text-[13px] text-[color:var(--text)]">{value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

function TagsSection({ tags }: { tags: Record<string, string> }) {
  const entries = Object.entries(tags);
  return (
    <section>
      <SectionHeader title="Tags" />
      <div className="overflow-hidden rounded-[12px] border border-[color:var(--border-soft)] bg-[color:var(--surface)] shadow-[var(--shadow-1)]">
        {entries.length === 0 ? (
          <div className="flex items-center justify-center py-6 text-[13px] text-[color:var(--text-muted)]">
            No tags
          </div>
        ) : (
          <dl className="grid grid-cols-2 sm:grid-cols-4">
            {entries.map(([k, v]) => (
              <div key={k} className="border-b border-r border-[color:var(--border-soft)] px-4 py-3 last:border-r-0">
                <dt className="text-[10.5px] font-medium uppercase tracking-[0.04em] text-[color:var(--text-muted)]">
                  {k}
                </dt>
                <dd className="mt-1 text-[13px] text-[color:var(--text)]">{v}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>
    </section>
  );
}

function FlociInternalsStrip() {
  return (
    <section className="rounded-[10px] border border-[color:var(--warn-soft-border)] bg-[color:var(--warn-soft)] px-4 py-3">
      <div className="flex items-start gap-2">
        <Info className="mt-0.5 size-3.5 shrink-0 text-[color:color-mix(in_oklab,var(--warn)_60%,var(--text))]" aria-hidden />
        <p className="text-[12.5px] leading-[1.5] text-[color:var(--text-muted)]">
          Floci stores route table entries in the EC2 API but{" "}
          <strong className="text-[color:color-mix(in_oklab,var(--warn)_60%,var(--text))]">
            does not enforce them
          </strong>{" "}
          — Docker bridge networking ignores route tables. The "make subnet public" recipe works
          in the UI exactly as in real AWS, but Floci-side, all subnets are equally reachable.
        </p>
      </div>
    </section>
  );
}

function SectionHeader({ title }: { title: string }) {
  return (
    <h2 className="text-[14px] font-semibold tracking-[-0.01em] text-[color:var(--text)]">
      {title}
    </h2>
  );
}

function DetailSkeleton() {
  return (
    <div className="flex flex-col gap-6">
      <div className="rounded-[12px] border border-[color:var(--border-soft)] bg-[color:var(--surface)] p-4">
        <div className="flex flex-col gap-3">
          <Skeleton className="h-3.5 w-32" />
          <Skeleton className="h-3.5 w-48" />
        </div>
      </div>
    </div>
  );
}

function ErrorBlock({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  const view = mapError(error);
  return (
    <div className="flex flex-col items-start gap-2 rounded-[12px] border border-[color:var(--err-soft-border)] bg-[color:var(--err-soft)] px-4 py-4">
      <div className="flex items-center gap-2 text-[14px] font-semibold text-[color:var(--err)]">
        <AlertCircle className="size-4" />
        {view.title}
      </div>
      <p className="text-[12.5px] text-[color:var(--text-muted)]">{view.description}</p>
      {view.hint && <p className="text-[11.5px] text-[color:var(--text-faint)]">{view.hint}</p>}
      <Button variant="ghost" size="sm" onClick={onRetry} className="mt-1">
        <RefreshCw className="size-3.5" />
        Retry
      </Button>
    </div>
  );
}
