"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { AlertCircle, HardDrive, RefreshCw, Terminal, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/common/empty-state";
import { PathBreadcrumb } from "@/components/s3/path-breadcrumb";
import { ObjectTable } from "@/components/s3/object-table";
import { BucketStatsStrip } from "@/components/s3/bucket-stats-strip";
import { ObjectDetailSheet } from "@/components/s3/object-detail-sheet";
import { PresignedUrlDialog } from "@/components/s3/presigned-url-dialog";
import { UploadZone } from "@/components/s3/upload-zone";
import { UploadProgress } from "@/components/s3/upload-progress";
import { SdkSnippetDialog } from "@/components/common/sdk-snippet-dialog";
import { useObjects } from "@/lib/hooks/use-objects";
import { useBuckets } from "@/lib/hooks/use-buckets";
import { useUploads } from "@/lib/hooks/use-uploads";
import { pushRecent } from "@/lib/hooks/use-recents";
import { useEndpoint } from "@/components/endpoint-provider";
import { mapError } from "@/lib/errors";

export function BucketDetail({
  bucket,
  prefix,
}: {
  bucket: string;
  prefix: string;
}) {
  const router = useRouter();
  const search = useSearchParams();
  const { displayEndpoint, region } = useEndpoint();
  const { data, isPending, isError, error, refetch, isFetching } = useObjects(
    bucket,
    prefix,
  );
  const { data: bucketsData } = useBuckets();
  const bucketMeta = bucketsData?.find((b) => b.name === bucket);
  const { uploads, addFiles, dismiss } = useUploads(bucket, prefix);
  const [presignKey, setPresignKey] = useState<string | null>(null);
  const [snippetOpen, setSnippetOpen] = useState(false);

  useEffect(() => {
    pushRecent("bucket", bucket, prefix || undefined);
  }, [bucket, prefix]);

  const selectedKey = search.get("select");
  const cli = `aws --endpoint-url ${displayEndpoint} s3 cp ./file.txt s3://${bucket}/${prefix}file.txt`;

  const setSelected = useCallback(
    (key: string | null) => {
      const params = new URLSearchParams(search.toString());
      if (key === null) params.delete("select");
      else params.set("select", key);
      const qs = params.toString();
      router.replace(qs ? `/s3?${qs}` : `/s3`, { scroll: false });
    },
    [router, search],
  );

  // Hidden file input — clicking the Upload button opens it.
  const onPickFiles = () => {
    const input = document.createElement("input");
    input.type = "file";
    input.multiple = true;
    input.onchange = () => {
      if (input.files) addFiles(Array.from(input.files));
    };
    input.click();
  };

  return (
    <>
      <header className="flex items-start gap-4 pb-3">
        <div className="flex-1 min-w-0">
          <h1 className="flex flex-wrap items-center gap-2.5 text-[22px] font-semibold tracking-[-0.015em] text-[color:var(--text)]">
            <HardDrive className="size-5 text-[color:var(--accent)]" />
            <span className="font-mono text-[18px] leading-[1.2]">{bucket}</span>
            {bucketMeta && (
              <span className="inline-flex items-center gap-1 rounded-[4px] border border-[color:var(--border-soft)] bg-[color:var(--surface)] px-1.5 py-0.5 text-[10.5px] font-mono text-[color:var(--text-muted)]">
                {bucketMeta.region}
              </span>
            )}
          </h1>
          <p className="mt-1 max-w-[60ch] break-all text-[12.5px] text-[color:var(--text-muted)]">
            <span className="font-mono text-[color:var(--text-1)]">
              {displayEndpoint}/{bucket}/{prefix}
            </span>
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
          <Button onClick={onPickFiles}>
            <Upload className="size-3.5" />
            Upload
          </Button>
        </div>
      </header>

      <div className="mb-3">
        <BucketStatsStrip bucket={bucket} createdAt={bucketMeta?.createdAt} />
      </div>

      <div className="mb-4">
        <PathBreadcrumb bucket={bucket} prefix={prefix} />
      </div>

      {uploads.length > 0 && (
        <div className="mb-3">
          <UploadProgress uploads={uploads} onDismiss={dismiss} />
        </div>
      )}

      <UploadZone bucket={bucket} prefix={prefix} onFiles={addFiles}>
        {isPending ? (
          <LoadingSkeleton />
        ) : isError ? (
          <ErrorBlock error={error} onRetry={() => void refetch()} />
        ) : data.folders.length === 0 && data.objects.length === 0 ? (
          <EmptyState
            icon={Upload}
            title={prefix ? "This folder is empty" : "This bucket is empty"}
            description={
              prefix
                ? `Drop files anywhere on this page to upload into ${prefix}.`
                : "Drop files anywhere on this page to upload, or use the CLI to bulk-load."
            }
            primaryAction={{
              label: "Upload files",
              icon: Upload,
              onClick: onPickFiles,
            }}
            cliCommand={cli}
            size="inline"
          />
        ) : (
          <ObjectTable
            bucket={bucket}
            prefix={prefix}
            listing={data}
            onSelectObject={setSelected}
            onPresignObject={setPresignKey}
          />
        )}
      </UploadZone>

      <ObjectDetailSheet
        bucket={bucket}
        objectKey={selectedKey}
        onClose={() => setSelected(null)}
        onPresign={setPresignKey}
      />

      <PresignedUrlDialog
        open={presignKey !== null}
        onOpenChange={(open) => !open && setPresignKey(null)}
        bucket={bucket}
        objectKey={presignKey}
      />
      <SdkSnippetDialog
        open={snippetOpen}
        onOpenChange={setSnippetOpen}
        topicIds={["s3-list-objects", "s3-put-object", "s3-list-buckets"]}
        defaultTopicId="s3-list-objects"
        context={{ endpoint: displayEndpoint, region, bucket, prefix }}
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
        {Array.from({ length: 6 }).map((_, i) => (
          <div
            key={i}
            className="flex items-center gap-2.5 border-b border-[color:var(--border-soft)] px-[var(--row-pad-x)] last:border-b-0"
            style={{ height: "var(--row-h)" }}
          >
            <Skeleton className="size-3.5" />
            <Skeleton className="h-3.5 w-48" />
            <Skeleton className="ml-auto h-3.5 w-12" />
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
