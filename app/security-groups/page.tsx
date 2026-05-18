"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertCircle, Plus, RefreshCw, Shield, Terminal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/common/empty-state";
import { SgTable } from "@/components/security-groups/sg-table";
import { SgDetail } from "@/components/security-groups/sg-detail";
import { CreateSgDialog } from "@/components/security-groups/create-sg-dialog";
import { DeleteSgDialog } from "@/components/security-groups/delete-sg-dialog";
import { SdkSnippetDialog } from "@/components/common/sdk-snippet-dialog";
import {
  useSecurityGroups,
  type SgRow,
} from "@/lib/hooks/use-security-groups";
import { useEndpoint } from "@/components/endpoint-provider";
import { mapError } from "@/lib/errors";

export default function SecurityGroupsPage() {
  return (
    <div className="fci-page mx-auto w-full max-w-[1280px]">
      <Suspense fallback={<TableSkeleton />}>
        <SgSurface />
      </Suspense>
    </div>
  );
}

function SgSurface() {
  const search = useSearchParams();
  const sgId = search.get("sg");
  return sgId ? <SgDetail sgId={sgId} /> : <SgListView />;
}

function SgListView() {
  const router = useRouter();
  const search = useSearchParams();
  const action = search.get("action");
  const { displayEndpoint, region } = useEndpoint();
  const { data, isPending, isError, error, refetch, isFetching } =
    useSecurityGroups();
  const [creating, setCreating] = useState(false);
  const [deleting, setDeleting] = useState<SgRow | null>(null);
  const [snippetOpen, setSnippetOpen] = useState(false);
  const [snippetGroup, setSnippetGroup] = useState<SgRow | null>(null);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- legit: one-shot URL command
    if (action === "create") setCreating(true);
    if (action === "snippet") setSnippetOpen(true);
    if (action) {
      const next = new URLSearchParams(search.toString());
      next.delete("action");
      const qs = next.toString();
      router.replace(qs ? `/security-groups?${qs}` : "/security-groups", {
        scroll: false,
      });
    }
  }, [action, router, search]);

  const groups = data ?? [];
  const cli = `aws --endpoint-url ${displayEndpoint} ec2 create-security-group --group-name my-sg --description "demo" --vpc-id vpc-default`;

  return (
    <>
      <header className="flex items-start gap-4 pb-5">
        <div className="flex-1">
          <h1 className="flex items-center gap-2.5 text-[22px] font-semibold tracking-[-0.015em] text-[color:var(--text)]">
            <Shield className="size-5 text-[color:var(--accent)]" />
            Security Groups
            <span className="inline-flex items-center gap-1 rounded-[4px] border border-[color:var(--ok-soft-border)] bg-[color:var(--ok-soft)] px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.04em] text-[color:color-mix(in_oklab,var(--ok)_55%,var(--text))]">
              <span className="size-1.5 rounded-full bg-[color:var(--ok)]" />
              Active
            </span>
          </h1>
          <p className="mt-1 max-w-[62ch] text-[13.5px] text-[color:var(--text-muted)]">
            Inbound and outbound rule sets. Floci stores rules over the EC2 API but does{" "}
            <strong className="text-[color:color-mix(in_oklab,var(--warn)_60%,var(--text))]">
              not enforce them
            </strong>{" "}
            at the network level — every rule renders with an{" "}
            <span className="font-mono text-[11.5px]">api-only</span> tag.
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
            Create group
          </Button>
        </div>
      </header>

      {isPending ? (
        <TableSkeleton />
      ) : isError ? (
        <ErrorBlock error={error} onRetry={() => void refetch()} />
      ) : groups.length === 0 ? (
        <EmptyState
          icon={Shield}
          title="No security groups yet"
          description="Floci auto-creates a 'default' group alongside the default VPC. Create your own to define inbound and outbound rule sets."
          primaryAction={{
            label: "Create your first group",
            icon: Plus,
            onClick: () => setCreating(true),
          }}
          cliCommand={cli}
        />
      ) : (
        <SgTable
          groups={groups}
          onDelete={(g) => setDeleting(g)}
          onSnippet={(g) => setSnippetGroup(g)}
        />
      )}

      <CreateSgDialog open={creating} onOpenChange={setCreating} />
      <DeleteSgDialog
        group={deleting}
        onOpenChange={(open) => !open && setDeleting(null)}
      />
      <SdkSnippetDialog
        open={snippetOpen}
        onOpenChange={setSnippetOpen}
        topicIds={["sg-list", "sg-authorize-ingress"]}
        defaultTopicId="sg-list"
        context={{ endpoint: displayEndpoint, region }}
      />
      <SdkSnippetDialog
        open={snippetGroup !== null}
        onOpenChange={(open) => !open && setSnippetGroup(null)}
        topicIds={["sg-authorize-ingress", "sg-list"]}
        defaultTopicId="sg-authorize-ingress"
        context={{
          endpoint: displayEndpoint,
          region,
          sgId: snippetGroup?.id,
          sgName: snippetGroup?.name,
          vpcId: snippetGroup?.vpcId,
        }}
      />
    </>
  );
}

function TableSkeleton() {
  return (
    <div className="flex flex-col gap-3.5">
      <div className="overflow-hidden rounded-[12px] border border-[color:var(--border-soft)] bg-[color:var(--surface)] shadow-[var(--shadow-1)]">
        <div className="border-b border-[color:var(--border-soft)] bg-[color:var(--surface-2)] px-[var(--row-pad-x)] py-2.5">
          <Skeleton className="h-3 w-24" />
        </div>
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="flex items-center gap-2.5 border-b border-[color:var(--border-soft)] px-[var(--row-pad-x)] last:border-b-0"
            style={{ height: "var(--row-h)" }}
          >
            <Skeleton className="size-3.5" />
            <Skeleton className="h-3.5 w-32" />
            <Skeleton className="ml-auto h-3.5 w-20" />
            <Skeleton className="h-3.5 w-16" />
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
