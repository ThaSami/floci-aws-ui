"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertCircle, HardDrive, Plus, RefreshCw, Terminal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/common/empty-state";
import { BucketTable } from "@/components/s3/bucket-table";
import type { BucketRow } from "@/lib/hooks/use-buckets";
import { BucketDetail } from "@/components/s3/bucket-detail";
import { CreateBucketDialog } from "@/components/s3/create-bucket-dialog";
import { DeleteBucketDialog } from "@/components/s3/delete-bucket-dialog";
import { SdkSnippetDialog } from "@/components/common/sdk-snippet-dialog";
import { useBuckets } from "@/lib/hooks/use-buckets";
import { useEndpoint } from "@/components/endpoint-provider";
import { mapError } from "@/lib/errors";

export default function S3Page() {
  return (
    <div className="fci-page mx-auto w-full max-w-[1280px]">
      <Suspense fallback={null}>
        <S3Router />
      </Suspense>
    </div>
  );
}

function S3Router() {
  const search = useSearchParams();
  const bucket = search.get("bucket") ?? "";
  const prefix = search.get("prefix") ?? "";

  if (bucket) {
    return <BucketDetail bucket={bucket} prefix={prefix} />;
  }
  return <BucketListView />;
}

function BucketListView() {
  const router = useRouter();
  const search = useSearchParams();
  const action = search.get("action");
  const { displayEndpoint, region } = useEndpoint();
  const { data, isPending, isError, error, refetch, isFetching } = useBuckets();
  const [creating, setCreating] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [snippetOpen, setSnippetOpen] = useState(false);
  const [snippetBucket, setSnippetBucket] = useState<BucketRow | null>(null);

  // Pick up command-palette intent (?action=create / ?action=snippet), then
  // strip the param so reload doesn't keep re-opening the dialog.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- legit: one-shot URL command
    if (action === "create") setCreating(true);
    if (action === "snippet") setSnippetOpen(true);
    if (action) {
      const next = new URLSearchParams(search.toString());
      next.delete("action");
      const qs = next.toString();
      router.replace(qs ? `/s3?${qs}` : "/s3", { scroll: false });
    }
  }, [action, router, search]);

  const buckets = data ?? [];
  const cli = `aws --endpoint-url ${displayEndpoint} s3 mb s3://my-bucket`;

  return (
    <>
      <header className="flex items-start gap-4 pb-5">
        <div className="flex-1">
          <h1 className="flex items-center gap-2.5 text-[22px] font-semibold tracking-[-0.015em] text-[color:var(--text)]">
            <HardDrive className="size-5 text-[color:var(--accent)]" />
            S3
            <span className="inline-flex items-center gap-1 rounded-[4px] border border-[color:var(--ok-soft-border)] bg-[color:var(--ok-soft)] px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.04em] text-[color:color-mix(in_oklab,var(--ok)_55%,var(--text))]">
              <span className="size-1.5 rounded-full bg-[color:var(--ok)]" />
              Active
            </span>
          </h1>
          <p className="mt-1 max-w-[60ch] text-[13.5px] text-[color:var(--text-muted)]">
            Object storage. Buckets are flat namespaces — Floci serves them path-style at{" "}
            <span className="font-mono text-[color:var(--text-1)]">
              {displayEndpoint}/&lt;bucket&gt;/&lt;key&gt;
            </span>
            .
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
            Create bucket
          </Button>
        </div>
      </header>

      {isPending ? (
        <LoadingSkeleton />
      ) : isError ? (
        <ErrorBlock error={error} onRetry={() => void refetch()} />
      ) : buckets.length === 0 ? (
        <EmptyState
          icon={HardDrive}
          title="No buckets here yet"
          description="Create your first bucket to start storing objects. Floci's S3 accepts every standard SDK and CLI flag — nothing here is fake."
          primaryAction={{
            label: "Create your first bucket",
            icon: Plus,
            onClick: () => setCreating(true),
          }}
          cliCommand={cli}
        />
      ) : (
        <BucketTable
          buckets={buckets}
          onDelete={(n) => setDeleting(n)}
          onSnippet={(b) => setSnippetBucket(b)}
        />
      )}

      <CreateBucketDialog open={creating} onOpenChange={setCreating} />
      <DeleteBucketDialog
        bucket={deleting}
        onOpenChange={(open) => !open && setDeleting(null)}
      />
      <SdkSnippetDialog
        open={snippetOpen}
        onOpenChange={setSnippetOpen}
        topicIds={["s3-list-buckets", "s3-list-objects", "s3-put-object"]}
        defaultTopicId="s3-list-buckets"
        context={{ endpoint: displayEndpoint, region }}
      />
      <SdkSnippetDialog
        open={snippetBucket !== null}
        onOpenChange={(open) => !open && setSnippetBucket(null)}
        topicIds={["s3-list-objects", "s3-put-object", "s3-list-buckets"]}
        defaultTopicId="s3-list-objects"
        context={{
          endpoint: displayEndpoint,
          region,
          bucket: snippetBucket?.name,
        }}
      />
    </>
  );
}

function LoadingSkeleton() {
  return (
    <div className="flex flex-col gap-3.5">
      <Skeleton className="h-8 w-72" />
      <div className="overflow-hidden rounded-[12px] border border-[color:var(--border-soft)] bg-[color:var(--surface)] shadow-[var(--shadow-1)]">
        <div className="border-b border-[color:var(--border-soft)] bg-[color:var(--surface-2)] px-[var(--row-pad-x)] py-2.5">
          <Skeleton className="h-3 w-20" />
        </div>
        {Array.from({ length: 5 }).map((_, i) => (
          <div
            key={i}
            className="flex items-center gap-2.5 border-b border-[color:var(--border-soft)] px-[var(--row-pad-x)] last:border-b-0"
            style={{ height: "var(--row-h)" }}
          >
            <Skeleton className="size-3.5" />
            <Skeleton className="h-3.5 w-48" />
            <Skeleton className="ml-auto h-3.5 w-16" />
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
