"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  MessageSquare,
  Pause,
  Play,
  Plus,
  RefreshCw,
  Send,
  Terminal,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/common/empty-state";
import { QueueTable } from "@/components/sqs/queue-table";
import { QueueDetail } from "@/components/sqs/queue-detail";
import { CreateQueueDialog } from "@/components/sqs/create-queue-dialog";
import { DeleteQueueDialog } from "@/components/sqs/delete-queue-dialog";
import { PurgeQueueDialog } from "@/components/sqs/purge-queue-dialog";
import { SdkSnippetDialog } from "@/components/common/sdk-snippet-dialog";
import { useQueues, type QueueRow } from "@/lib/hooks/use-queues";
import { useEndpoint } from "@/components/endpoint-provider";
import { mapError } from "@/lib/errors";

type TypeFilter = "All" | "Standard" | "FIFO";

export default function SQSPage() {
  return (
    <div className="fci-page mx-auto w-full max-w-[1280px]">
      {/* useSearchParams() requires a Suspense boundary under static export
          so prerender doesn't bail out. */}
      <Suspense fallback={<TableSkeleton />}>
        <SqsSurface />
      </Suspense>
    </div>
  );
}

function SqsSurface() {
  const search = useSearchParams();
  const queueName = search.get("queue");
  return queueName ? <QueueDetail queueName={queueName} /> : <QueueListView />;
}

function QueueListView() {
  const router = useRouter();
  const search = useSearchParams();
  const action = search.get("action");
  const { displayEndpoint, region } = useEndpoint();
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("All");
  const { data, isPending, isError, error, refetch, isFetching } =
    useQueues(autoRefresh);
  const [creating, setCreating] = useState(false);
  const [purgeTarget, setPurgeTarget] = useState<QueueRow | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<QueueRow | null>(null);
  const [snippetOpen, setSnippetOpen] = useState(false);
  const [snippetQueue, setSnippetQueue] = useState<QueueRow | null>(null);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- legit: one-shot URL command
    if (action === "create") setCreating(true);
    if (action === "snippet") setSnippetOpen(true);
    if (action) {
      const next = new URLSearchParams(search.toString());
      next.delete("action");
      const qs = next.toString();
      router.replace(qs ? `/sqs?${qs}` : "/sqs", { scroll: false });
    }
  }, [action, router, search]);

  const queues = data ?? [];
  const cli = `aws --endpoint-url ${displayEndpoint} sqs create-queue --queue-name my-queue`;

  return (
    <>
      <header className="flex items-start gap-4 pb-5">
        <div className="flex-1">
          <h1 className="flex items-center gap-2.5 text-[22px] font-semibold tracking-[-0.015em] text-[color:var(--text)]">
            <MessageSquare className="size-5 text-[color:var(--accent)]" />
            SQS
            <span className="inline-flex items-center gap-1 rounded-[4px] border border-[color:var(--ok-soft-border)] bg-[color:var(--ok-soft)] px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.04em] text-[color:color-mix(in_oklab,var(--ok)_55%,var(--text))]">
              <span className="size-1.5 rounded-full bg-[color:var(--ok)]" />
              Active
            </span>
          </h1>
          <p className="mt-1 max-w-[60ch] text-[13.5px] text-[color:var(--text-muted)]">
            Message queues — Standard for throughput, FIFO for order. Depths refresh every 5 s
            while auto-refresh is on.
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
            Create queue
          </Button>
        </div>
      </header>

      {/* Toolbar — type filter (left) + auto-refresh indicator (right). */}
      <div className="mb-3.5 flex items-center gap-2.5">
        <TypeFilterPill value={typeFilter} onChange={setTypeFilter} />
        <div className="ml-auto">
          <AutoRefreshToggle on={autoRefresh} onChange={setAutoRefresh} fetching={isFetching} />
        </div>
      </div>

      {isPending ? (
        <TableSkeleton />
      ) : isError ? (
        <ErrorBlock error={error} onRetry={() => void refetch()} />
      ) : queues.length === 0 ? (
        <EmptyState
          icon={Send}
          title="No queues yet"
          description="Create a queue, send a message, peek the body — Floci runs standard and FIFO modes locally with no quota and no cost."
          primaryAction={{
            label: "Create your first queue",
            icon: Plus,
            onClick: () => setCreating(true),
          }}
          cliCommand={cli}
        />
      ) : (
        <QueueTable
          queues={queues}
          filterType={typeFilter}
          onPurge={(q) => setPurgeTarget(q)}
          onDelete={(q) => setDeleteTarget(q)}
          onSnippet={(q) => setSnippetQueue(q)}
        />
      )}

      <CreateQueueDialog open={creating} onOpenChange={setCreating} />
      <PurgeQueueDialog
        queue={purgeTarget}
        onOpenChange={(open) => !open && setPurgeTarget(null)}
      />
      <DeleteQueueDialog
        queue={deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
      />
      <SdkSnippetDialog
        open={snippetOpen}
        onOpenChange={setSnippetOpen}
        topicIds={["sqs-create-queue", "sqs-send-message", "sqs-receive-message"]}
        defaultTopicId="sqs-create-queue"
        context={{ endpoint: displayEndpoint, region }}
      />
      <SdkSnippetDialog
        open={snippetQueue !== null}
        onOpenChange={(open) => !open && setSnippetQueue(null)}
        topicIds={["sqs-send-message", "sqs-receive-message", "sqs-create-queue"]}
        defaultTopicId="sqs-send-message"
        context={{
          endpoint: displayEndpoint,
          region,
          queueUrl: snippetQueue?.displayUrl,
          queueName: snippetQueue?.name,
          fifo: snippetQueue?.type === "FIFO",
        }}
      />
    </>
  );
}

function TypeFilterPill({
  value,
  onChange,
}: {
  value: TypeFilter;
  onChange: (v: TypeFilter) => void;
}) {
  const opts: TypeFilter[] = ["All", "Standard", "FIFO"];
  return (
    <div
      role="radiogroup"
      aria-label="Filter by type"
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
          {o}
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
      {on ? <Pause className="size-3" /> : <Play className="size-3" />}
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
