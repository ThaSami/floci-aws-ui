"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ChevronLeft,
  Info,
  Network,
  RefreshCw,
  Shield,
  Terminal,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useSecurityGroupDetail,
  type RuleDirection,
  type SgRule,
} from "@/lib/hooks/use-security-group-detail";
import { useSecurityGroups, type SgRow } from "@/lib/hooks/use-security-groups";
import { useRevokeRule } from "@/lib/hooks/use-sg-rules";
import { SgRuleTable } from "@/components/security-groups/sg-rule-table";
import { AddRuleDialog } from "@/components/security-groups/add-rule-dialog";
import { DeleteSgDialog } from "@/components/security-groups/delete-sg-dialog";
import { UsedByPanel } from "@/components/security-groups/used-by-panel";
import { SdkSnippetDialog } from "@/components/common/sdk-snippet-dialog";
import { pushRecent } from "@/lib/hooks/use-recents";
import { useEndpoint } from "@/components/endpoint-provider";
import { mapError, toastError } from "@/lib/errors";
import { toast } from "sonner";

export function SgDetail({ sgId }: { sgId: string }) {
  const router = useRouter();
  const { data, isPending, isError, error, refetch, isFetching } =
    useSecurityGroupDetail(sgId);
  const { data: allGroups } = useSecurityGroups();
  const { mutate: revoke } = useRevokeRule();
  const { displayEndpoint, region } = useEndpoint();
  const [addRuleDir, setAddRuleDir] = useState<RuleDirection | null>(null);
  const [deleteRow, setDeleteRow] = useState<SgRow | null>(null);
  const [snippetOpen, setSnippetOpen] = useState(false);

  useEffect(() => {
    if (data) pushRecent("sg", data.id, data.name);
  }, [data]);

  const isProtected = data?.name === "default";
  const rowForDelete: SgRow | undefined = allGroups?.find((g) => g.id === sgId);

  const onRevoke = (rule: SgRule) => {
    if (!data) return;
    revoke(
      { groupId: data.id, rule },
      {
        onSuccess: () => {
          toast.success(
            `${rule.direction === "inbound" ? "Inbound" : "Outbound"} rule revoked`,
          );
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
          onClick={() => router.push("/security-groups")}
          className="text-[color:var(--text-muted)]"
        >
          <ChevronLeft className="size-3.5" />
          All security groups
        </Button>
      </div>
      <header className="flex items-start gap-4 pb-3">
        <div className="flex-1 min-w-0">
          <h1 className="flex flex-wrap items-center gap-2.5 text-[22px] font-semibold tracking-[-0.015em] text-[color:var(--text)]">
            <Shield className="size-5 text-[color:var(--accent)]" />
            <span className="font-mono text-[18px] leading-[1.2]">{sgId}</span>
            {data?.name && (
              <span className="rounded-[4px] border border-[color:var(--border-soft)] bg-[color:var(--surface)] px-1.5 py-0.5 text-[12px] text-[color:var(--text-1)]">
                {data.name}
              </span>
            )}
          </h1>
          {data && (
            <p className="mt-1 max-w-[60ch] text-[12.5px] text-[color:var(--text-muted)]">
              {data.description}
              {data.vpcId && (
                <>
                  {" · "}
                  <Link
                    href={`/vpc?vpc=${encodeURIComponent(data.vpcId)}`}
                    className="inline-flex items-center gap-1 font-mono text-[color:var(--text-1)] hover:text-[color:var(--accent-text)]"
                  >
                    <Network className="size-3" />
                    {data.vpcId}
                  </Link>
                </>
              )}
            </p>
          )}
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
          <Button
            variant="ghost"
            disabled={!rowForDelete || isProtected}
            onClick={() => rowForDelete && setDeleteRow(rowForDelete)}
            className="text-[color:var(--err)] disabled:text-[color:var(--text-muted)]"
          >
            <Trash2 className="size-3.5" />
            {isProtected ? "Default — protected" : "Delete"}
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
        <div className="flex flex-col gap-5">
          <SgRuleTable
            direction="inbound"
            rules={data.inbound}
            onAddRule={() => setAddRuleDir("inbound")}
            onRevoke={onRevoke}
          />
          <SgRuleTable
            direction="outbound"
            rules={data.outbound}
            onAddRule={() => setAddRuleDir("outbound")}
            onRevoke={onRevoke}
          />
          <UsedByPanel sgId={data.id} />
          {Object.keys(data.tags).length > 0 && (
            <section>
              <div className="mb-2.5 flex items-baseline gap-2">
                <h2 className="text-[14px] font-semibold tracking-[-0.01em] text-[color:var(--text)]">
                  Tags
                </h2>
                <span className="text-[11.5px] text-[color:var(--text-muted)] tabular-nums">
                  {Object.keys(data.tags).length}
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {Object.entries(data.tags).map(([k, v]) => (
                  <span
                    key={k}
                    className="inline-flex items-center gap-1.5 rounded-[6px] border border-[color:var(--border-soft)] bg-[color:var(--surface)] px-2 py-1 text-[11.5px]"
                  >
                    <span className="text-[color:var(--text-muted)]">{k}</span>
                    <span className="font-mono text-[color:var(--text)]">{v || "—"}</span>
                  </span>
                ))}
              </div>
            </section>
          )}
          <FlociInternalsStrip />
        </div>
      )}

      {data && (
        <AddRuleDialog
          open={addRuleDir !== null}
          onOpenChange={(open) => !open && setAddRuleDir(null)}
          direction={addRuleDir ?? "inbound"}
          groupId={data.id}
          vpcId={data.vpcId}
        />
      )}
      <DeleteSgDialog
        group={deleteRow}
        onOpenChange={(open) => {
          if (!open) setDeleteRow(null);
        }}
        onDeleted={() => router.push("/security-groups")}
      />
      <SdkSnippetDialog
        open={snippetOpen}
        onOpenChange={setSnippetOpen}
        topicIds={["sg-authorize-ingress", "sg-list"]}
        defaultTopicId="sg-authorize-ingress"
        context={{
          endpoint: displayEndpoint,
          region,
          sgId: data?.id,
          sgName: data?.name,
          vpcId: data?.vpcId,
        }}
      />
    </>
  );
}

function FlociInternalsStrip() {
  return (
    <Link
      href="https://floci.io/floci/services/ec2/"
      target="_blank"
      rel="noopener noreferrer"
      className="group flex items-start gap-3 rounded-[12px] border border-dashed border-[color:color-mix(in_oklab,var(--warn)_25%,var(--border))] bg-[color:var(--warn-soft)] p-3.5 text-[12px] text-[color:color-mix(in_oklab,var(--warn)_60%,var(--text))] transition-colors hover:bg-[color:var(--bg-sunken)]"
    >
      <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden />
      <span>
        <strong className="font-semibold">Rules are stored, not enforced.</strong>{" "}
        Floci returns this group&apos;s rules over the API exactly as written, but does not
        filter traffic between containers based on them — every rule above is intent, not
        a firewall.{" "}
        <span className="text-[color:var(--text)] group-hover:text-[color:var(--accent-text)]">
          Floci docs →
        </span>
      </span>
    </Link>
  );
}

function DetailSkeleton() {
  return (
    <div className="flex flex-col gap-5">
      <Skeleton className="h-40 w-full" />
      <Skeleton className="h-40 w-full" />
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
