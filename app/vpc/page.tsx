"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertCircle, Network, Plus, RefreshCw, Terminal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/common/empty-state";
import { VpcTable } from "@/components/vpc/vpc-table";
import { VpcDetail } from "@/components/vpc/vpc-detail";
import { CreateVpcDialog } from "@/components/vpc/create-vpc-dialog";
import { DeleteVpcDialog } from "@/components/vpc/delete-vpc-dialog";
import {
  useCreateDefaultVpc,
  useVpcs,
  type VpcRow,
} from "@/lib/hooks/use-vpcs";
import { SdkSnippetDialog } from "@/components/common/sdk-snippet-dialog";
import { useEndpoint } from "@/components/endpoint-provider";
import { mapError, toastError } from "@/lib/errors";
import { toast } from "sonner";

export default function VpcPage() {
  return (
    <div className="fci-page mx-auto w-full max-w-[1280px]">
      <Suspense fallback={<TableSkeleton />}>
        <VpcSurface />
      </Suspense>
    </div>
  );
}

function VpcSurface() {
  const search = useSearchParams();
  const vpcId = search.get("vpc");
  return vpcId ? <VpcDetail vpcId={vpcId} /> : <VpcListView />;
}

function VpcListView() {
  const router = useRouter();
  const search = useSearchParams();
  const action = search.get("action");
  const { displayEndpoint, region } = useEndpoint();
  const { data, isPending, isError, error, refetch, isFetching } = useVpcs();
  const [creating, setCreating] = useState(false);
  const [deleting, setDeleting] = useState<VpcRow | null>(null);
  const [snippetOpen, setSnippetOpen] = useState(false);
  const [snippetVpc, setSnippetVpc] = useState<VpcRow | null>(null);
  const provision = useCreateDefaultVpc();

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- legit: one-shot URL command
    if (action === "create") setCreating(true);
    if (action === "snippet") setSnippetOpen(true);
    if (action) {
      const next = new URLSearchParams(search.toString());
      next.delete("action");
      const qs = next.toString();
      router.replace(qs ? `/vpc?${qs}` : "/vpc", { scroll: false });
    }
  }, [action, router, search]);

  const vpcs = data ?? [];
  const createCli = `aws --endpoint-url ${displayEndpoint} ec2 create-vpc --cidr-block 10.0.0.0/16`;
  const defaultCli = `aws --endpoint-url ${displayEndpoint} ec2 create-default-vpc`;

  const onProvision = () => {
    provision.mutate(undefined, {
      onSuccess: (id) => {
        toast.success("Default VPC provisioned", {
          description: id || "vpc-default",
        });
      },
      onError: (err) => toastError(err),
    });
  };

  return (
    <>
      <header className="flex items-start gap-4 pb-5">
        <div className="flex-1">
          <h1 className="flex items-center gap-2.5 text-[22px] font-semibold tracking-[-0.015em] text-[color:var(--text)]">
            <Network className="size-5 text-[color:var(--accent)]" />
            VPC
            <span className="inline-flex items-center gap-1 rounded-[4px] border border-[color:var(--ok-soft-border)] bg-[color:var(--ok-soft)] px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.04em] text-[color:color-mix(in_oklab,var(--ok)_55%,var(--text))]">
              <span className="size-1.5 rounded-full bg-[color:var(--ok)]" />
              Active
            </span>
          </h1>
          <p className="mt-1 max-w-[60ch] text-[13.5px] text-[color:var(--text-muted)]">
            Virtual private clouds. Floci stores VPCs and subnets as API metadata — Docker
            handles the actual networking. Default VPC <span className="font-mono">vpc-default</span>{" "}
            ({" "}
            <span className="font-mono text-[color:var(--text-1)]">172.31.0.0/16</span>) is auto-provisioned lazily.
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
            Create VPC
          </Button>
        </div>
      </header>

      {isPending ? (
        <TableSkeleton />
      ) : isError ? (
        <ErrorBlock error={error} onRetry={() => void refetch()} />
      ) : vpcs.length === 0 ? (
        <EmptyState
          icon={Network}
          title="No VPCs in this region yet"
          description="Floci provisions vpc-default lazily on first regional use. Either provision it now, or create a custom CIDR. Subnets, route tables, and the default IGW come along automatically."
          primaryAction={{
            label: provision.isPending ? "Provisioning…" : "Provision default VPC",
            icon: Plus,
            onClick: onProvision,
          }}
          secondaryAction={{
            label: "Create custom VPC",
            onClick: () => setCreating(true),
          }}
          cliCommand={`${defaultCli}\n${createCli}`}
        />
      ) : (
        <VpcTable
          vpcs={vpcs}
          onDelete={(v) => setDeleting(v)}
          onSnippet={(v) => setSnippetVpc(v)}
        />
      )}

      <CreateVpcDialog open={creating} onOpenChange={setCreating} />
      <DeleteVpcDialog
        vpc={deleting}
        onOpenChange={(open) => !open && setDeleting(null)}
      />
      <SdkSnippetDialog
        open={snippetOpen}
        onOpenChange={setSnippetOpen}
        topicIds={["vpc-list", "vpc-create"]}
        defaultTopicId="vpc-list"
        context={{ endpoint: displayEndpoint, region }}
      />
      <SdkSnippetDialog
        open={snippetVpc !== null}
        onOpenChange={(open) => !open && setSnippetVpc(null)}
        topicIds={["vpc-create", "vpc-list"]}
        defaultTopicId="vpc-create"
        context={{
          endpoint: displayEndpoint,
          region,
          vpcId: snippetVpc?.id,
          cidr: snippetVpc?.cidr,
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
