"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  Plus,
  RefreshCw,
  Server,
  Terminal,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/common/empty-state";
import { InstanceTable } from "@/components/ec2/instance-table";
import { InstanceDetail } from "@/components/ec2/instance-detail";
import { LaunchInstanceDialog } from "@/components/ec2/launch-instance-dialog";
import { TerminateInstanceDialog } from "@/components/ec2/terminate-instance-dialog";
import { SdkSnippetDialog } from "@/components/common/sdk-snippet-dialog";
import { useInstances, type InstanceRow } from "@/lib/hooks/use-instances";
import { useEndpoint } from "@/components/endpoint-provider";
import { mapError } from "@/lib/errors";

type StateFilter = "All" | "running" | "stopped" | "pending" | "terminated";

export default function EC2Page() {
  return (
    <div className="fci-page mx-auto w-full max-w-[1280px]">
      <Suspense fallback={<TableSkeleton />}>
        <Ec2Surface />
      </Suspense>
    </div>
  );
}

function Ec2Surface() {
  const search = useSearchParams();
  const instanceId = search.get("instance");
  return instanceId ? (
    <InstanceDetail instanceId={instanceId} />
  ) : (
    <InstanceListView />
  );
}

function InstanceListView() {
  const router = useRouter();
  const search = useSearchParams();
  const action = search.get("action");
  const { displayEndpoint, region } = useEndpoint();
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [stateFilter, setStateFilter] = useState<StateFilter>("All");
  const { data, isPending, isError, error, refetch, isFetching } =
    useInstances(autoRefresh);
  const [launching, setLaunching] = useState(false);
  const [snippetOpen, setSnippetOpen] = useState(false);
  const [snippetInstance, setSnippetInstance] = useState<InstanceRow | null>(null);
  const [terminateTarget, setTerminateTarget] = useState<InstanceRow | null>(null);

  // One-shot: pick up command-palette intent from the URL, then strip the param.
  // This is the correct React pattern for reading a one-shot command from URL params.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- legit: one-shot URL command
    if (action === "create") setLaunching(true);
    if (action === "snippet") setSnippetOpen(true);
    if (action) {
      const next = new URLSearchParams(search.toString());
      next.delete("action");
      const qs = next.toString();
      router.replace(qs ? `/ec2?${qs}` : "/ec2", { scroll: false });
    }
  }, [action, router, search]);

  const instances = data ?? [];
  const cli = `aws --endpoint-url ${displayEndpoint} ec2 describe-instances`;

  return (
    <>
      <header className="flex items-start gap-4 pb-5">
        <div className="flex-1">
          <h1 className="flex items-center gap-2.5 text-[22px] font-semibold tracking-[-0.015em] text-[color:var(--text)]">
            <Server className="size-5 text-[color:var(--accent)]" />
            EC2
            <span className="inline-flex items-center gap-1 rounded-[4px] border border-[color:var(--ok-soft-border)] bg-[color:var(--ok-soft)] px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.04em] text-[color:color-mix(in_oklab,var(--ok)_55%,var(--text))]">
              <span className="size-1.5 rounded-full bg-[color:var(--ok)]" />
              Active
            </span>
          </h1>
          <p className="mt-1 max-w-[60ch] text-[13.5px] text-[color:var(--text-muted)]">
            Virtual servers — each instance is a real Docker container. Floci seeds a default VPC, subnets, and security group so you can launch with no networking setup.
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
          <Button onClick={() => setLaunching(true)}>
            <Plus className="size-3.5" />
            Launch instance
          </Button>
        </div>
      </header>

      {/* Toolbar */}
      <div className="mb-3.5 flex items-center gap-2.5">
        <StateFilterPill value={stateFilter} onChange={setStateFilter} />
        <div className="ml-auto">
          <AutoRefreshToggle on={autoRefresh} onChange={setAutoRefresh} fetching={isFetching} />
        </div>
      </div>

      {isPending ? (
        <TableSkeleton />
      ) : isError ? (
        <ErrorBlock error={error} onRetry={() => void refetch()} />
      ) : instances.length === 0 ? (
        <EmptyState
          icon={Server}
          title="No instances yet"
          description="Launch your first instance to start exploring. Floci's EC2 spawns real Docker containers — every AMI maps to a public image."
          primaryAction={{
            label: "Launch your first instance",
            icon: Plus,
            onClick: () => setLaunching(true),
          }}
          cliCommand={cli}
        />
      ) : (
        <InstanceTable
          instances={instances}
          filterState={stateFilter}
          onTerminate={(i) => setTerminateTarget(i)}
          onSnippet={(i) => setSnippetInstance(i)}
        />
      )}

      <LaunchInstanceDialog open={launching} onOpenChange={setLaunching} />
      <TerminateInstanceDialog
        instance={terminateTarget}
        onOpenChange={(open) => !open && setTerminateTarget(null)}
      />
      <SdkSnippetDialog
        open={snippetOpen}
        onOpenChange={setSnippetOpen}
        topicIds={["ec2-run-instances", "ec2-describe-instances", "ec2-terminate-instances"]}
        defaultTopicId="ec2-run-instances"
        context={{ endpoint: displayEndpoint, region }}
      />
      <SdkSnippetDialog
        open={snippetInstance !== null}
        onOpenChange={(open) => !open && setSnippetInstance(null)}
        topicIds={["ec2-describe-instances", "ec2-run-instances", "ec2-terminate-instances"]}
        defaultTopicId="ec2-describe-instances"
        context={{
          endpoint: displayEndpoint,
          region,
          instanceId: snippetInstance?.id,
          amiId: snippetInstance?.ami,
          instanceType: snippetInstance?.type,
        }}
      />
    </>
  );
}

function StateFilterPill({
  value,
  onChange,
}: {
  value: StateFilter;
  onChange: (v: StateFilter) => void;
}) {
  const opts: StateFilter[] = ["All", "running", "stopped", "pending", "terminated"];
  return (
    <div
      role="radiogroup"
      aria-label="Filter by state"
      className="inline-flex h-8 items-center rounded-[7px] border border-[color:var(--border-soft)] bg-[color:var(--surface-3)] p-0.5"
    >
      {opts.map((o) => (
        <button
          key={o}
          type="button"
          role="radio"
          aria-checked={value === o}
          onClick={() => onChange(o)}
          className={
            "inline-flex h-6 items-center rounded-[5px] px-2.5 text-[12px] font-medium transition-colors " +
            (value === o
              ? "bg-[color:var(--elevated)] text-[color:var(--text)] shadow-[var(--shadow-1)]"
              : "text-[color:var(--text-muted)] hover:text-[color:var(--text-1)]")
          }
        >
          {o === "All" ? "All" : o.charAt(0).toUpperCase() + o.slice(1)}
        </button>
      ))}
    </div>
  );
}

function AutoRefreshToggle({
  on,
  onChange,
  fetching,
}: {
  on: boolean;
  onChange: (next: boolean) => void;
  fetching: boolean;
}) {
  return (
    <button
      type="button"
      onClick={() => onChange(!on)}
      aria-pressed={on}
      className="inline-flex h-8 items-center gap-2 rounded-[7px] border border-[color:var(--border-soft)] bg-[color:var(--surface)] px-2.5 text-[12px] transition-colors hover:bg-[color:var(--surface-2)]"
    >
      <span className="relative inline-flex size-2">
        {on && (
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[color:var(--ok)] opacity-60" />
        )}
        <span
          className={
            "relative inline-flex size-2 rounded-full " +
            (on ? "bg-[color:var(--ok)]" : "bg-[color:var(--text-faint)]")
          }
        />
      </span>
      <span className="text-[color:var(--text-1)]">
        {on ? (
          <>
            Auto-refresh ·{" "}
            <span className="tabular-nums text-[color:var(--text-muted)]">5 s</span>
            {fetching && <span className="ml-1 text-[color:var(--text-faint)]">·</span>}
          </>
        ) : (
          "Auto-refresh paused"
        )}
      </span>
    </button>
  );
}

function TableSkeleton() {
  return (
    <div className="flex flex-col gap-3.5">
      <div className="overflow-hidden rounded-[12px] border border-[color:var(--border-soft)] bg-[color:var(--surface)] shadow-[var(--shadow-1)]">
        <div className="border-b border-[color:var(--border-soft)] bg-[color:var(--surface-2)] px-[var(--row-pad-x)] py-2.5">
          <Skeleton className="h-3 w-24" />
        </div>
        {Array.from({ length: 5 }).map((_, i) => (
          <div
            key={i}
            className="flex items-center gap-2.5 border-b border-[color:var(--border-soft)] px-[var(--row-pad-x)] last:border-b-0"
            style={{ height: "var(--row-h)" }}
          >
            <Skeleton className="size-3.5" />
            <Skeleton className="h-3.5 w-48" />
            <Skeleton className="ml-auto h-3.5 w-12" />
            <Skeleton className="h-3.5 w-12" />
            <Skeleton className="h-3.5 w-24" />
          </div>
        ))}
      </div>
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
