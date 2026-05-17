"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  ChevronRight,
  CornerUpLeft,
  CornerUpRight,
  MessageSquare,
  RefreshCw,
  Terminal,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { SendMessageForm } from "@/components/sqs/send-message-form";
import { ReceivePanel } from "@/components/sqs/receive-panel";
import { QueueAttributes } from "@/components/sqs/queue-attributes";
import { PurgeQueueDialog } from "@/components/sqs/purge-queue-dialog";
import { DeleteQueueDialog } from "@/components/sqs/delete-queue-dialog";
import { RedriveDialog } from "@/components/sqs/redrive-dialog";
import { SdkSnippetDialog } from "@/components/common/sdk-snippet-dialog";
import { useQueues, type QueueRow } from "@/lib/hooks/use-queues";
import { pushRecent } from "@/lib/hooks/use-recents";
import { useEndpoint } from "@/components/endpoint-provider";
import { mapError } from "@/lib/errors";
import { cn } from "@/lib/utils";

export function QueueDetail({ queueName }: { queueName: string }) {
  const { displayEndpoint, region } = useEndpoint();
  const { data, isPending, isError, error, refetch, isFetching } =
    useQueues(true);
  const [purgeTarget, setPurgeTarget] = useState<QueueRow | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<QueueRow | null>(null);
  const [redriving, setRedriving] = useState(false);
  const [snippetOpen, setSnippetOpen] = useState(false);

  useEffect(() => {
    pushRecent("queue", queueName);
  }, [queueName]);

  const queue = useMemo(
    () => data?.find((q) => q.name === queueName) ?? null,
    [data, queueName],
  );

  // Compute the inverse DLQ map: which queues feed into this one.
  const sourceQueues = useMemo(() => {
    if (!queue?.isDlq || !data) return [];
    return data.filter((q) => q.dlqName === queue.name);
  }, [data, queue]);

  if (isPending) {
    return (
      <div className="flex flex-col gap-4">
        <Skeleton className="h-9 w-72" />
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <Skeleton className="h-[460px] rounded-[12px]" />
          <Skeleton className="h-[460px] rounded-[12px]" />
        </div>
      </div>
    );
  }

  if (isError || !data) {
    const view = mapError(error);
    return (
      <div className="rounded-[12px] border border-[color:color-mix(in_oklab,var(--err)_25%,var(--border))] bg-[color:var(--err-soft)] p-5">
        <h2 className="text-[14px] font-semibold text-[color:var(--text)]">
          {view.title}
        </h2>
        <p className="mt-1 text-[12.5px] text-[color:var(--text-1)]">
          {view.description}
        </p>
        <Button
          variant="outline"
          size="sm"
          className="mt-3"
          onClick={() => void refetch()}
        >
          <RefreshCw className="size-3.5" />
          Try again
        </Button>
      </div>
    );
  }

  if (!queue) {
    return (
      <div className="rounded-[12px] border border-[color:var(--border-soft)] bg-[color:var(--surface)] p-6 text-center">
        <h2 className="text-[14px] font-semibold text-[color:var(--text)]">
          Queue not found
        </h2>
        <p className="mt-1 text-[12.5px] text-[color:var(--text-muted)]">
          <span className="font-mono">{queueName}</span> isn&apos;t in the list
          right now.
        </p>
        <Button
          variant="outline"
          size="sm"
          className="mt-3"
          render={
            <Link href="/sqs">
              <ArrowLeft className="size-3.5" />
              Back to queues
            </Link>
          }
        />

      </div>
    );
  }

  return (
    <>
      <header className="flex items-start gap-4 pb-3">
        <div className="min-w-0 flex-1">
          <nav
            className="mb-2 flex items-center gap-1 text-[12px] text-[color:var(--text-muted)]"
            aria-label="Breadcrumb"
          >
            <Link
              href="/sqs"
              className="inline-flex items-center gap-1 transition-colors hover:text-[color:var(--text-1)]"
            >
              <MessageSquare className="size-3" />
              SQS
            </Link>
            <ChevronRight className="size-3 text-[color:var(--text-faint)]" />
            <span className="font-mono text-[color:var(--text-1)]">
              {queue.name}
            </span>
          </nav>
          <h1 className="flex flex-wrap items-center gap-2.5 text-[22px] font-semibold tracking-[-0.015em] text-[color:var(--text)]">
            <MessageSquare className="size-5 text-[color:var(--accent)]" />
            <span className="font-mono text-[18px] leading-[1.2]">
              {queue.name}
            </span>
            <span className="fci-qtype" data-t={queue.type}>
              {queue.type}
            </span>
            {queue.isDlq && (
              <span className="inline-flex items-center gap-1 rounded-[4px] border border-[color:color-mix(in_oklab,var(--warn)_30%,var(--border))] bg-[color:var(--warn-soft)] px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.04em] text-[color:color-mix(in_oklab,var(--warn)_55%,var(--text))]">
                <AlertTriangle className="size-2.5" />
                Dead-letter queue
              </span>
            )}
          </h1>
          <p className="mt-1 max-w-[60ch] break-all text-[12px] text-[color:var(--text-muted)]">
            <span className="font-mono text-[color:var(--text-1)]">
              {queue.displayUrl}
            </span>
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <Tooltip>
            <TooltipTrigger
              render={
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Refresh"
                  onClick={() => void refetch()}
                  disabled={isFetching}
                >
                  <RefreshCw
                    className={cn("size-3.5", isFetching && "animate-spin")}
                  />
                </Button>
              }
            />
            <TooltipContent side="bottom">
              Refresh queue stats now
            </TooltipContent>
          </Tooltip>
          <Button variant="ghost" onClick={() => setSnippetOpen(true)}>
            <Terminal className="size-3.5" />
            SDK snippet
          </Button>
          <Button variant="outline" onClick={() => setPurgeTarget(queue)}>
            Purge
          </Button>
          <Button variant="destructive" onClick={() => setDeleteTarget(queue)}>
            <Trash2 className="size-3.5" />
            Delete
          </Button>
        </div>
      </header>

      <StatsStrip queue={queue} />

      {queue.dlqName && (
        <DlqOnSource
          queueName={queue.name}
          dlqName={queue.dlqName}
          maxReceiveCount={queue.maxReceiveCount}
        />
      )}
      {queue.isDlq && (
        <DlqOnSelf
          sources={sourceQueues}
          onRedrive={() => setRedriving(true)}
          depth={queue.depth}
        />
      )}

      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-[1.05fr_1fr]">
        <SendMessageForm queue={queue} />
        <ReceivePanel queue={queue} />
      </div>

      <div className="mt-4">
        <QueueAttributes queue={queue} />
      </div>

      <p className="mt-4 text-[11px] text-[color:var(--text-faint)]">
        Endpoint{" "}
        <span className="font-mono text-[color:var(--text-muted)]">
          {displayEndpoint}
        </span>
        . FIFO ordering, visibility-timeout cooldowns, and at-least-once
        delivery semantics behave the same against Floci as real SQS.
      </p>

      <PurgeQueueDialog
        queue={purgeTarget}
        onOpenChange={(open) => !open && setPurgeTarget(null)}
      />
      <DeleteQueueDialog
        queue={deleteTarget}
        onOpenChange={(open) => {
          if (!open) {
            setDeleteTarget(null);
          }
        }}
      />
      <RedriveDialog
        dlq={queue.isDlq ? queue : null}
        sources={sourceQueues}
        open={redriving}
        onOpenChange={setRedriving}
      />
      <SdkSnippetDialog
        open={snippetOpen}
        onOpenChange={setSnippetOpen}
        topicIds={["sqs-send-message", "sqs-receive-message", "sqs-create-queue"]}
        defaultTopicId="sqs-send-message"
        context={{
          endpoint: displayEndpoint,
          region,
          queueUrl: queue.displayUrl,
          queueName: queue.name,
          fifo: queue.type === "FIFO",
        }}
      />
    </>
  );
}

function StatsStrip({ queue }: { queue: QueueRow }) {
  const stats: Array<{ label: string; value: string; hint?: string }> = [
    {
      label: "Approx depth",
      value: queue.depth.toLocaleString(),
      hint: "Messages available to receive",
    },
    {
      label: "In flight",
      value: queue.inFlight.toLocaleString(),
      hint: "Received and not yet deleted",
    },
    {
      label: "Delayed",
      value: queue.delayed.toLocaleString(),
      hint: "Held by DelaySeconds until visible",
    },
    {
      label: "Visibility",
      value: `${queue.visibilityTimeoutSec}s`,
      hint: "Default visibility timeout",
    },
    {
      label: "Retention",
      value: humanDuration(queue.retentionSec),
      hint: "How long unconsumed messages survive",
    },
  ];
  return (
    <div className="grid grid-cols-2 gap-px overflow-hidden rounded-[10px] border border-[color:var(--border-soft)] bg-[color:var(--border-soft)] shadow-[var(--shadow-1)] sm:grid-cols-3 lg:grid-cols-5">
      {stats.map((s) => (
        <div
          key={s.label}
          className="flex flex-col gap-0.5 bg-[color:var(--surface)] px-3.5 py-2.5"
          title={s.hint}
        >
          <span className="text-[10.5px] font-medium uppercase tracking-[0.05em] text-[color:var(--text-muted)]">
            {s.label}
          </span>
          <span className="font-mono text-[16px] font-semibold tabular-nums text-[color:var(--text)]">
            {s.value}
          </span>
        </div>
      ))}
    </div>
  );
}

function DlqOnSource({
  queueName,
  dlqName,
  maxReceiveCount,
}: {
  queueName: string;
  dlqName: string;
  maxReceiveCount?: number;
}) {
  return (
    <div className="mt-3 flex flex-wrap items-center gap-2 rounded-[10px] border border-[color:var(--border-soft)] bg-[color:var(--surface-2)] px-3.5 py-2 text-[12px]">
      <CornerUpRight className="size-3.5 text-[color:var(--text-muted)]" />
      <span className="text-[color:var(--text-muted)]">
        After{" "}
        <b className="font-semibold text-[color:var(--text)]">
          {maxReceiveCount ?? "?"}
        </b>{" "}
        failed receives,{" "}
        <span className="font-mono text-[color:var(--text-1)]">{queueName}</span>{" "}
        redrives to
      </span>
      <Link
        href={`/sqs?queue=${encodeURIComponent(dlqName)}`}
        className="inline-flex items-center gap-1 rounded-[4px] border border-[color:var(--border-soft)] bg-[color:var(--surface)] px-1.5 py-0.5 font-mono text-[11.5px] text-[color:var(--text)] transition-colors hover:border-[color:var(--border-strong)] hover:bg-[color:var(--surface-3)]"
      >
        {dlqName}
        <ArrowRight className="size-3" />
      </Link>
    </div>
  );
}

function DlqOnSelf({
  sources,
  depth,
  onRedrive,
}: {
  sources: QueueRow[];
  depth: number;
  onRedrive: () => void;
}) {
  return (
    <div className="mt-3 flex flex-col gap-2 rounded-[10px] border border-[color:color-mix(in_oklab,var(--warn)_22%,var(--border-soft))] bg-[color:var(--warn-soft)] px-3.5 py-2.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-[12px] font-semibold text-[color:color-mix(in_oklab,var(--warn)_55%,var(--text))]">
          <AlertTriangle className="size-3.5" />
          {sources.length > 0 ? (
            <>
              Acts as a DLQ for {sources.length}{" "}
              {sources.length === 1 ? "queue" : "queues"}
            </>
          ) : (
            <>Dead-letter queue</>
          )}
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={onRedrive}
          disabled={depth === 0}
          title={
            depth === 0
              ? "Nothing to redrive — queue is empty"
              : "Move messages back to a source queue"
          }
        >
          <CornerUpLeft className="size-3.5" />
          Redrive
        </Button>
      </div>
      {sources.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          {sources.map((s) => (
            <Link
              key={s.name}
              href={`/sqs?queue=${encodeURIComponent(s.name)}`}
              className="inline-flex items-center gap-1 rounded-[4px] border border-[color:var(--border-soft)] bg-[color:var(--surface)] px-1.5 py-0.5 font-mono text-[11.5px] text-[color:var(--text-1)] transition-colors hover:border-[color:var(--border-strong)] hover:bg-[color:var(--surface-2)]"
            >
              {s.name}
              <ArrowLeft className="size-3" />
            </Link>
          ))}
        </div>
      )}
      <p className="text-[11px] text-[color:var(--text-muted)]">
        Redrive fires a <span className="font-mono">StartMessageMoveTask</span>{" "}
        that asynchronously moves up to {depth.toLocaleString()} messages back
        to a source.
      </p>
    </div>
  );
}

function humanDuration(sec: number): string {
  if (!Number.isFinite(sec) || sec <= 0) return "—";
  if (sec >= 86400) {
    const d = sec / 86400;
    return d % 1 === 0 ? `${d}d` : `${d.toFixed(1)}d`;
  }
  if (sec >= 3600) return `${Math.round(sec / 3600)}h`;
  if (sec >= 60) return `${Math.round(sec / 60)}m`;
  return `${sec}s`;
}
