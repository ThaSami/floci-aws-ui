"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertCircle, Plus, RefreshCw, Terminal, Waypoints } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/common/empty-state";
import { RtTable } from "@/components/route-tables/rt-table";
import { RtDetail } from "@/components/route-tables/rt-detail";
import { CreateRtDialog } from "@/components/route-tables/create-rt-dialog";
import { DeleteRtDialog } from "@/components/route-tables/delete-rt-dialog";
import { SdkSnippetDialog } from "@/components/common/sdk-snippet-dialog";
import {
  useRouteTables,
  type RtRow,
} from "@/lib/hooks/use-route-tables";
import { useEndpoint } from "@/components/endpoint-provider";
import { mapError } from "@/lib/errors";

export default function RouteTablesPage() {
  return (
    <div className="fci-page mx-auto w-full max-w-[1280px]">
      <Suspense fallback={<TableSkeleton />}>
        <RtSurface />
      </Suspense>
    </div>
  );
}

function RtSurface() {
  const search = useSearchParams();
  const rtId = search.get("rt");
  return rtId ? <RtDetail rtId={rtId} /> : <RtListView />;
}

function RtListView() {
  const router = useRouter();
  const search = useSearchParams();
  const action = search.get("action");
  const { displayEndpoint, region } = useEndpoint();
  const { data, isPending, isError, error, refetch, isFetching } = useRouteTables();
  const [creating, setCreating] = useState(false);
  const [deleting, setDeleting] = useState<RtRow | null>(null);
  const [snippetOpen, setSnippetOpen] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- legit: one-shot URL command
    if (action === "create") setCreating(true);
    if (action === "snippet") setSnippetOpen(true);
    if (action) {
      const next = new URLSearchParams(search.toString());
      next.delete("action");
      const qs = next.toString();
      router.replace(qs ? `/route-tables?${qs}` : "/route-tables", { scroll: false });
    }
  }, [action, router, search]);

  const rts = data ?? [];
  const cli = `aws --endpoint-url ${displayEndpoint} ec2 describe-route-tables`;

  return (
    <>
      <header className="flex items-start gap-4 pb-5">
        <div className="flex-1">
          <h1 className="flex items-center gap-2.5 text-[22px] font-semibold tracking-[-0.015em] text-[color:var(--text)]">
            <Waypoints className="size-5 text-[color:var(--accent)]" />
            Route Tables
            <span className="inline-flex items-center gap-1 rounded-[4px] border border-[color:var(--ok-soft-border)] bg-[color:var(--ok-soft)] px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.04em] text-[color:color-mix(in_oklab,var(--ok)_55%,var(--text))]">
              <span className="size-1.5 rounded-full bg-[color:var(--ok)]" />
              API metadata
            </span>
          </h1>
          <p className="mt-1.5 text-[12.5px] leading-[1.5] text-[color:var(--text-muted)]">
            Floci stores route entries in the EC2 API but{" "}
            <strong className="text-[color:color-mix(in_oklab,var(--warn)_60%,var(--text))]">
              does not enforce them
            </strong>{" "}
            — Docker bridge networking ignores route tables.
          </p>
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
          <Button onClick={() => setCreating(true)}>
            <Plus className="size-3.5" />
            Create Route Table
          </Button>
        </div>
      </header>

      {isPending ? (
        <TableSkeleton />
      ) : isError ? (
        <ErrorBlock error={error} onRetry={() => void refetch()} />
      ) : rts.length === 0 ? (
        <EmptyState
          icon={Waypoints}
          title="No route tables yet"
          description="Every VPC gets a Main route table automatically. Create a custom route table to add explicit routes and subnet associations."
          primaryAction={{
            label: "Create route table",
            icon: Plus,
            onClick: () => setCreating(true),
          }}
          cliCommand={cli}
        />
      ) : (
        <RtTable
          rts={rts}
          onDelete={setDeleting}
          onSnippet={(rt) => {
            router.push(
              `/route-tables?rt=${encodeURIComponent(rt.id)}&action=snippet`,
            );
          }}
        />
      )}

      <CreateRtDialog open={creating} onOpenChange={setCreating} />
      <DeleteRtDialog
        rt={deleting}
        onOpenChange={(open) => {
          if (!open) setDeleting(null);
        }}
      />
      <SdkSnippetDialog
        open={snippetOpen}
        onOpenChange={setSnippetOpen}
        topicIds={["route-table-create", "route-create", "route-table-associate"]}
        defaultTopicId="route-table-create"
        context={{ endpoint: displayEndpoint, region }}
      />
    </>
  );
}

function TableSkeleton() {
  return (
    <div className="rounded-[12px] border border-[color:var(--border-soft)] bg-[color:var(--surface)] p-4">
      <div className="flex flex-col gap-3">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="flex items-center gap-3">
            <Skeleton className="size-4 rounded" />
            <Skeleton className="h-3.5 w-32" />
            <Skeleton className="ml-auto h-3.5 w-20" />
            <Skeleton className="h-3.5 w-16" />
            <Skeleton className="h-3.5 w-20" />
          </div>
        ))}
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
