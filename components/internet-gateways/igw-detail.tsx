"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Cable,
  ChevronLeft,
  Info,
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
import { useInternetGatewayDetail } from "@/lib/hooks/use-internet-gateway-detail";
import { useDeleteInternetGateway } from "@/lib/hooks/use-internet-gateways";
import { useEndpoint } from "@/components/endpoint-provider";
import { SdkSnippetDialog } from "@/components/common/sdk-snippet-dialog";
import { DeleteIgwDialog } from "@/components/internet-gateways/delete-igw-dialog";
import { AttachIgwDialog } from "@/components/internet-gateways/attach-igw-dialog";
import { DetachIgwConfirm } from "@/components/internet-gateways/detach-igw-confirm";
import { pushRecent } from "@/lib/hooks/use-recents";
import { mapError } from "@/lib/errors";
import { cn } from "@/lib/utils";

export function IgwDetail({ igwId }: { igwId: string }) {
  const router = useRouter();
  const { displayEndpoint, region } = useEndpoint();
  const { data, isPending, isError, error, refetch, isFetching } = useInternetGatewayDetail(igwId);

  const [deleting, setDeleting] = useState(false);
  const [snippetOpen, setSnippetOpen] = useState(false);
  const [attaching, setAttaching] = useState(false);
  const [detaching, setDetaching] = useState(false);

  useEffect(() => {
    if (data) pushRecent("igw", data.id, data.name);
  }, [data]);

  return (
    <>
      <div className="pb-3">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => router.push("/internet-gateways")}
          className="text-[color:var(--text-muted)]"
        >
          <ChevronLeft className="size-3.5" />
          All Internet Gateways
        </Button>
      </div>
      <header className="flex items-start gap-4 pb-3">
        <div className="flex-1 min-w-0">
          <h1 className="flex flex-wrap items-center gap-2.5 text-[22px] font-semibold tracking-[-0.015em] text-[color:var(--text)]">
            <Cable className="size-5 text-[color:var(--accent)]" />
            <span className="font-mono text-[18px] leading-[1.2]">{igwId}</span>
            {data?.name && (
              <span className="rounded-[4px] border border-[color:var(--border-soft)] bg-[color:var(--surface)] px-1.5 py-0.5 text-[12px] text-[color:var(--text-1)]">
                {data.name}
              </span>
            )}
            {data?.isDefault && (
              <span className="inline-flex items-center rounded-[4px] border border-[color:var(--accent-soft-border)] bg-[color:var(--accent-soft)] px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.04em] text-[color:var(--accent-text)]">
                default
              </span>
            )}
          </h1>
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
          {!data?.attachments.length && (
            <Button variant="ghost" onClick={() => setAttaching(true)}>
              <Cable className="size-3.5" />
              Attach to VPC
            </Button>
          )}
          {data?.attachments.length === 1 && (
            <Button
              variant="ghost"
              onClick={() => setDetaching(true)}
              className="text-[color:var(--warn)]"
            >
              <Cable className="size-3.5" />
              Detach
            </Button>
          )}
          <Button
            variant="ghost"
            disabled={!!data?.attachments.length}
            onClick={() => setDeleting(true)}
            className="text-[color:var(--err)] disabled:text-[color:var(--text-muted)]"
          >
            <Trash2 className="size-3.5" />
            {data?.attachments.length ? "Attached — detach first" : "Delete"}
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
        <div className="flex flex-col gap-6">
          <Overview detail={data} />
          <AttachmentsTable
            attachments={data.attachments}
            onDetach={() => setDetaching(true)}
          />
          <TagsSection tags={data.tags} />
          <FlociInternalsStrip />
        </div>
      )}

      <DeleteIgwDialog
        igw={deleting && data ? { id: data.id, name: data.name, attachedVpcId: data.attachments[0]?.vpcId, isDefault: data.isDefault, state: data.attachments[0]?.state ?? "detached", tags: data.tags } : null}
        onOpenChange={(open) => {
          if (!open) setDeleting(false);
          if (!open) router.push("/internet-gateways");
        }}
      />
      {data && (
        <AttachIgwDialog
          igwId={data.id}
          open={attaching}
          onOpenChange={setAttaching}
        />
      )}
      {data && data.attachments[0] && (
        <DetachIgwConfirm
          igwId={data.id}
          vpcId={data.attachments[0].vpcId}
          open={detaching}
          onOpenChange={(open) => {
            if (!open) setDetaching(false);
          }}
        />
      )}
      {data && (
        <SdkSnippetDialog
          open={snippetOpen}
          onOpenChange={setSnippetOpen}
          topicIds={["igw-create", "igw-attach"]}
          defaultTopicId="igw-attach"
          context={{
            endpoint: displayEndpoint,
            region,
            igwId: data.id,
            vpcId: data.attachments[0]?.vpcId,
          }}
        />
      )}
    </>
  );
}

function Overview({ detail }: { detail: NonNullable<ReturnType<typeof useInternetGatewayDetail>["data"]> }) {
  const rows: Array<[string, React.ReactNode]> = [
    ["ID", <span key="id" className="font-mono">{detail.id}</span>],
    ["State", detail.attachments.length ? "Attached" : "Detached"],
    ["Default", detail.isDefault ? "Yes" : "No"],
  ];
  if (detail.attachments[0]) {
    rows.push([
      "Attached VPC",
      <Link
        key="vpc"
        href={`/vpc?vpc=${encodeURIComponent(detail.attachments[0].vpcId)}`}
        className="font-mono text-[12.5px] text-[color:var(--accent-text)] hover:underline"
      >
        {detail.attachments[0].vpcId}
      </Link>,
    ]);
  }
  return (
    <section>
      <SectionHeader title="Overview" />
      <div className="overflow-hidden rounded-[12px] border border-[color:var(--border-soft)] bg-[color:var(--surface)] shadow-[var(--shadow-1)]">
        <dl className="grid grid-cols-2 sm:grid-cols-5">
          {rows.map(([label, value]) => (
            <div
              key={label as string}
              className="border-b border-r border-[color:var(--border-soft)] px-4 py-3 last:border-r-0"
            >
              <dt className="text-[10.5px] font-medium uppercase tracking-[0.04em] text-[color:var(--text-muted)]">
                {label as string}
              </dt>
              <dd className="mt-1 text-[13px] text-[color:var(--text)]">{value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

function AttachmentsTable({
  attachments,
  onDetach,
}: {
  attachments: { vpcId: string; state: string }[];
  onDetach: () => void;
}) {
  return (
    <section>
      <SectionHeader title="VPC Attachments" />
      <div className="overflow-hidden rounded-[12px] border border-[color:var(--border-soft)] bg-[color:var(--surface)] shadow-[var(--shadow-1)]">
        {attachments.length === 0 ? (
          <div className="flex items-center justify-center py-10 text-[13px] text-[color:var(--text-muted)]">
            Not attached to any VPC
          </div>
        ) : (
          <table className="w-full border-collapse text-[13px]">
            <thead>
              <tr>
                <th className="border-b border-[color:var(--border-soft)] bg-[color:var(--surface-2)] px-[var(--row-pad-x)] py-2.5 text-left text-[11px] font-medium uppercase tracking-[0.04em] text-[color:var(--text-muted)]">
                  VPC
                </th>
                <th className="border-b border-[color:var(--border-soft)] bg-[color:var(--surface-2)] px-[var(--row-pad-x)] py-2.5 text-left text-[11px] font-medium uppercase tracking-[0.04em] text-[color:var(--text-muted)]">
                  State
                </th>
                <th className="border-b border-[color:var(--border-soft)] bg-[color:var(--surface-2)]" />
              </tr>
            </thead>
            <tbody>
              {attachments.map((a) => (
                <tr
                  key={a.vpcId}
                  className="group/row border-b border-[color:var(--border-soft)] last:border-b-0 hover:bg-[color:var(--surface-2)]"
                  style={{ height: "var(--row-h)" }}
                >
                  <td className="px-[var(--row-pad-x)]">
                    <Link
                      href={`/vpc?vpc=${encodeURIComponent(a.vpcId)}`}
                      className="font-mono text-[12.5px] text-[color:var(--accent-text)] hover:underline"
                    >
                      {a.vpcId}
                    </Link>
                  </td>
                  <td className="px-[var(--row-pad-x)]">
                    <span
                      className={cn(
                        "inline-flex items-center gap-1 rounded-[4px] border px-1.5 py-0.5 text-[10.5px] font-semibold uppercase tracking-[0.04em]",
                        a.state === "available"
                          ? "border-[color:var(--ok-soft-border)] bg-[color:var(--ok-soft)] text-[color:color-mix(in_oklab,var(--ok)_55%,var(--text))]"
                          : "border-[color:var(--border-soft)] bg-[color:var(--surface-3)] text-[color:var(--text-muted)]",
                      )}
                    >
                      <span
                        className={cn(
                          "size-1.5 rounded-full",
                          a.state === "available" ? "bg-[color:var(--ok)]" : "bg-[color:var(--text-faint)]",
                        )}
                      />
                      {a.state === "available" ? "Attached" : a.state}
                    </span>
                  </td>
                  <td className="px-2.5 text-right">
                    <span className="inline-flex translate-x-1 opacity-0 transition-all group-hover/row:translate-x-0 group-hover/row:opacity-100">
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        onClick={onDetach}
                        className="text-[color:var(--warn)]"
                        aria-label="Detach from VPC"
                      >
                        <Cable className="size-3.5" />
                      </Button>
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </section>
  );
}

function TagsSection({ tags }: { tags: Record<string, string> }) {
  const entries = Object.entries(tags);
  return (
    <section>
      <SectionHeader title="Tags" />
      <div className="overflow-hidden rounded-[12px] border border-[color:var(--border-soft)] bg-[color:var(--surface)] shadow-[var(--shadow-1)]">
        {entries.length === 0 ? (
          <div className="flex items-center justify-center py-6 text-[13px] text-[color:var(--text-muted)]">
            No tags
          </div>
        ) : (
          <dl className="grid grid-cols-2 sm:grid-cols-4">
            {entries.map(([k, v]) => (
              <div key={k} className="border-b border-r border-[color:var(--border-soft)] px-4 py-3 last:border-r-0">
                <dt className="text-[10.5px] font-medium uppercase tracking-[0.04em] text-[color:var(--text-muted)]">
                  {k}
                </dt>
                <dd className="mt-1 text-[13px] text-[color:var(--text)]">{v}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>
    </section>
  );
}

function FlociInternalsStrip() {
  return (
    <section className="rounded-[10px] border border-[color:var(--warn-soft-border)] bg-[color:var(--warn-soft)] px-4 py-3">
      <div className="flex items-start gap-2">
        <Info className="mt-0.5 size-3.5 shrink-0 text-[color:color-mix(in_oklab,var(--warn)_60%,var(--text))]" aria-hidden />
        <p className="text-[12.5px] leading-[1.5] text-[color:var(--text-muted)]">
          Floci stores internet gateway attachments in the EC2 API but{" "}
          <strong className="text-[color:color-mix(in_oklab,var(--warn)_60%,var(--text))]">
            does not enforce them
          </strong>{" "}
          — no real NAT or egress filtering happens. Attaching or detaching an IGW is pure bookkeeping.
        </p>
      </div>
    </section>
  );
}

function SectionHeader({ title }: { title: string }) {
  return (
    <h2 className="mb-2.5 text-[14px] font-semibold tracking-[-0.01em] text-[color:var(--text)]">
      {title}
    </h2>
  );
}

function DetailSkeleton() {
  return (
    <div className="flex flex-col gap-6">
      <div className="rounded-[12px] border border-[color:var(--border-soft)] bg-[color:var(--surface)] p-4">
        <div className="flex flex-col gap-3">
          <Skeleton className="h-3.5 w-32" />
          <Skeleton className="h-3.5 w-48" />
        </div>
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
