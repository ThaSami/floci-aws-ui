"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertCircle, Cable, Plus, RefreshCw, Terminal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/common/empty-state";
import { IgwTable } from "@/components/internet-gateways/igw-table";
import { IgwDetail } from "@/components/internet-gateways/igw-detail";
import { CreateIgwDialog } from "@/components/internet-gateways/create-igw-dialog";
import { DeleteIgwDialog } from "@/components/internet-gateways/delete-igw-dialog";
import { AttachIgwDialog } from "@/components/internet-gateways/attach-igw-dialog";
import { SdkSnippetDialog } from "@/components/common/sdk-snippet-dialog";
import {
  useInternetGateways,
  type IgwRow,
} from "@/lib/hooks/use-internet-gateways";
import { useEndpoint } from "@/components/endpoint-provider";
import { mapError, toastError } from "@/lib/errors";
import { toast } from "sonner";

export default function InternetGatewaysPage() {
  return (
    <div className="fci-page mx-auto w-full max-w-[1280px]">
      <Suspense fallback={<TableSkeleton />}>
        <IgwSurface />
      </Suspense>
    </div>
  );
}

function IgwSurface() {
  const search = useSearchParams();
  const igwId = search.get("igw");
  return igwId ? <IgwDetail igwId={igwId} /> : <IgwListView />;
}

function IgwListView() {
  const router = useRouter();
  const search = useSearchParams();
  const action = search.get("action");
  const { displayEndpoint, region } = useEndpoint();
  const { data, isPending, isError, error, refetch, isFetching } = useInternetGateways();
  const [creating, setCreating] = useState(false);
  const [deleting, setDeleting] = useState<IgwRow | null>(null);
  const [attaching, setAttaching] = useState<IgwRow | null>(null);
  const [snippetOpen, setSnippetOpen] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- legit: one-shot URL command
    if (action === "create") setCreating(true);
    if (action === "snippet") setSnippetOpen(true);
    if (action) {
      const next = new URLSearchParams(search.toString());
      next.delete("action");
      const qs = next.toString();
      router.replace(qs ? `/internet-gateways?${qs}` : "/internet-gateways", { scroll: false });
    }
  }, [action, router, search]);

  const igws = data ?? [];
  const cli = `aws --endpoint-url ${displayEndpoint} ec2 describe-internet-gateways`;

  return (
    <>
      <header className="flex items-start gap-4 pb-5">
        <div className="flex-1">
          <h1 className="flex items-center gap-2.5 text-[22px] font-semibold tracking-[-0.015em] text-[color:var(--text)]">
            <Cable className="size-5 text-[color:var(--accent)]" />
            Internet Gateways
            <span className="inline-flex items-center gap-1 rounded-[4px] border border-[color:var(--ok-soft-border)] bg-[color:var(--ok-soft)] px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.04em] text-[color:color-mix(in_oklab,var(--ok)_55%,var(--text))]">
              <span className="size-1.5 rounded-full bg-[color:var(--ok)]" />
              API metadata
            </span>
          </h1>
          <p className="mt-1.5 text-[12.5px] leading-[1.5] text-[color:var(--text-muted)]">
            Floci stores IGW attachments in the EC2 API but{" "}
            <strong className="text-[color:color-mix(in_oklab,var(--warn)_60%,var(--text))]">
              does not enforce them
            </strong>{" "}
            — no real NAT or egress filtering happens.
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
            Create IGW
          </Button>
        </div>
      </header>

      {isPending ? (
        <TableSkeleton />
      ) : isError ? (
        <ErrorBlock error={error} onRetry={() => void refetch()} />
      ) : igws.length === 0 ? (
        <EmptyState
          icon={Cable}
          title="No internet gateways yet"
          description="Create an internet gateway, then attach it to a VPC. Floci stores the attachment as metadata — real AWS would route internet egress through it."
          primaryAction={{
            label: "Create internet gateway",
            icon: Plus,
            onClick: () => setCreating(true),
          }}
          cliCommand={cli}
        />
      ) : (
        <IgwTable
          igws={igws}
          onDelete={setDeleting}
          onAttach={setAttaching}
          onDetach={(igw) => {
            if (igw.attachedVpcId) {
              router.push(
                `/internet-gateways?igw=${encodeURIComponent(igw.id)}`,
              );
            }
          }}
          onSnippet={(igw) => {
            router.push(
              `/internet-gateways?igw=${encodeURIComponent(igw.id)}&action=snippet`,
            );
          }}
        />
      )}

      <CreateIgwDialog open={creating} onOpenChange={setCreating} />
      <DeleteIgwDialog
        igw={deleting}
        onOpenChange={(open) => {
          if (!open) setDeleting(null);
        }}
      />
      {attaching && (
        <AttachIgwDialogInline
          igwId={attaching.id}
          open={!!attaching}
          onOpenChange={(open) => {
            if (!open) setAttaching(null);
          }}
        />
      )}
      <SdkSnippetDialog
        open={snippetOpen}
        onOpenChange={setSnippetOpen}
        topicIds={["igw-create", "igw-attach"]}
        defaultTopicId="igw-create"
        context={{ endpoint: displayEndpoint, region }}
      />
    </>
  );
}

/** Thin wrapper — the AttachIgwDialog from the list view has no IGW detail to bounce back to. */
function AttachIgwDialogInline({
  igwId,
  open,
  onOpenChange,
}: {
  igwId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  // Reuse the same dialog but outside the detail page context
  return (
    <AttachIgwDialog igwId={igwId} open={open} onOpenChange={onOpenChange} />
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
