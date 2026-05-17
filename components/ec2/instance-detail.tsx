"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  ChevronRight,
  Pause,
  Play,
  Plus,
  Power,
  RefreshCw,
  RotateCw,
  Server,
  TagIcon,
  Terminal,
  Trash2,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { TerminateInstanceDialog } from "@/components/ec2/terminate-instance-dialog";
import { SdkSnippetDialog } from "@/components/common/sdk-snippet-dialog";
import { EmptyState } from "@/components/common/empty-state";
import {
  useInstances,
  useStartInstances,
  useStopInstances,
  useRebootInstances,
  useCreateTags,
  useDeleteTags,
  useSecurityGroups,
} from "@/lib/hooks/use-instances";
import type { InstanceRow } from "@/lib/hooks/use-instances";
import { pushRecent } from "@/lib/hooks/use-recents";
import { useEndpoint } from "@/components/endpoint-provider";
import { mapError, toastError } from "@/lib/errors";
import { stateToStatusToken, amiLabel, AMI_BY_ID } from "@/lib/ec2/catalog";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import type { Tag } from "@aws-sdk/client-ec2";

type TabKey = "overview" | "network" | "security" | "console" | "tags" | "internals";

const TABS: { key: TabKey; label: string }[] = [
  { key: "overview", label: "Overview" },
  { key: "network", label: "Network" },
  { key: "security", label: "Security" },
  { key: "console", label: "Console" },
  { key: "tags", label: "Tags" },
  { key: "internals", label: "Floci internals" },
];

export function InstanceDetail({ instanceId }: { instanceId: string }) {
  const { displayEndpoint, region } = useEndpoint();
  const { data, isPending, isError, error, refetch, isFetching } =
    useInstances(true);
  const [tab, setTab] = useState<TabKey>("overview");
  const [terminateTarget, setTerminateTarget] = useState<InstanceRow | null>(null);
  const [snippetOpen, setSnippetOpen] = useState(false);

  useEffect(() => {
    pushRecent("instance", instanceId);
  }, [instanceId]);

  const instance = useMemo(
    () => data?.find((i) => i.id === instanceId) ?? null,
    [data, instanceId],
  );

  if (isPending) {
    return (
      <div className="flex flex-col gap-4">
        <Skeleton className="h-9 w-72" />
        <Skeleton className="h-[460px] rounded-[12px]" />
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
        {view.hint && (
          <p className="mt-2 text-[11.5px] leading-[1.5] text-[color:var(--text-muted)]">
            {view.hint}
          </p>
        )}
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

  if (!instance) {
    return (
      <div className="rounded-[12px] border border-[color:var(--border-soft)] bg-[color:var(--surface)] p-6 text-center">
        <h2 className="text-[14px] font-semibold text-[color:var(--text)]">
          Instance not found
        </h2>
        <p className="mt-1 text-[12.5px] text-[color:var(--text-muted)]">
          <span className="font-mono">{instanceId}</span> isn&apos;t in the list
          right now.
        </p>
        <Button
          variant="outline"
          size="sm"
          className="mt-3"
          render={<Link href="/ec2">Back to instances</Link>}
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
              href="/ec2"
              className="inline-flex items-center gap-1 transition-colors hover:text-[color:var(--text-1)]"
            >
              <Server className="size-3" />
              EC2
            </Link>
            <ChevronRight className="size-3 text-[color:var(--text-faint)]" />
            <span className="font-mono text-[color:var(--text-1)]">
              {instance.id}
            </span>
          </nav>
          <h1 className="flex flex-wrap items-center gap-2.5 text-[22px] font-semibold tracking-[-0.015em] text-[color:var(--text)]">
            <Server className="size-5 text-[color:var(--accent)]" />
            <span className="font-mono text-[18px] leading-[1.2]">
              {instance.name}
            </span>
            <StateBadge state={instance.state} />
          </h1>
          <p className="mt-1 max-w-[60ch] text-[12px] text-[color:var(--text-muted)]">
            {instance.type} · {amiLabel(instance.ami)} ·{" "}
            {instance.az ?? "—"}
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
            <TooltipContent side="bottom">Refresh instance</TooltipContent>
          </Tooltip>
          <Button variant="ghost" onClick={() => setSnippetOpen(true)}>
            <Terminal className="size-3.5" />
            SDK snippet
          </Button>
          <LifecycleActions
            instance={instance}
            onTerminate={() => setTerminateTarget(instance)}
          />
        </div>
      </header>

      {/* Tabs */}
      <div className="mb-4 flex items-center gap-1 border-b border-[color:var(--border-soft)]">
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key)}
            className={cn(
              "relative px-3 py-2.5 text-[13px] font-medium transition-colors",
              tab === t.key
                ? "text-[color:var(--text)]"
                : "text-[color:var(--text-muted)] hover:text-[color:var(--text-1)]",
            )}
          >
            {t.label}
            {tab === t.key && (
              <span className="absolute bottom-0 left-0 right-0 h-[2px] rounded-t bg-[color:var(--accent)]" />
            )}
          </button>
        ))}
      </div>

      {/* Tab content */}
      <div className="min-h-[300px]">
        {tab === "overview" && <OverviewTab instance={instance} />}
        {tab === "network" && <NetworkTab instance={instance} />}
        {tab === "security" && <SecurityTab instance={instance} />}
        {tab === "console" && <ConsoleTab />}
        {tab === "tags" && <TagsTab instance={instance} />}
        {tab === "internals" && <InternalsTab instance={instance} />}
      </div>

      <TerminateInstanceDialog
        instance={terminateTarget}
        onOpenChange={(open) => !open && setTerminateTarget(null)}
      />
      <SdkSnippetDialog
        open={snippetOpen}
        onOpenChange={setSnippetOpen}
        topicIds={[
          "ec2-describe-instances",
          "ec2-run-instances",
          "ec2-terminate-instances",
        ]}
        defaultTopicId="ec2-describe-instances"
        context={{
          endpoint: displayEndpoint,
          region,
          instanceId: instance.id,
          amiId: instance.ami,
          instanceType: instance.type,
        }}
      />
    </>
  );
}

function StateBadge({ state }: { state: string }) {
  const token = stateToStatusToken(state);
  const bg =
    token === "ok"
      ? "bg-[color:var(--ok-soft)] border-[color:var(--ok-soft-border)] text-[color:color-mix(in_oklab,var(--ok)_55%,var(--text))]"
      : token === "err"
        ? "bg-[color:var(--err-soft)] border-[color:color-mix(in_oklab,var(--err)_25%,var(--border))] text-[color:color-mix(in_oklab,var(--err)_55%,var(--text))]"
        : token === "warn"
          ? "bg-[color:var(--warn-soft)] border-[color:color-mix(in_oklab,var(--warn)_30%,var(--border))] text-[color:color-mix(in_oklab,var(--warn)_55%,var(--text))]"
          : "bg-[color:var(--surface-3)] border-[color:var(--border-soft)] text-[color:var(--text-muted)]";
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-[4px] border px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.04em] ${bg}`}
    >
      <span
        className={cn(
          "size-1.5 rounded-full",
          token === "ok" && "bg-[color:var(--ok)]",
          token === "warn" && "bg-[color:var(--warn)]",
          token === "err" && "bg-[color:var(--err)]",
          token === "faint" && "bg-[color:var(--text-faint)]",
        )}
      />
      {state}
    </span>
  );
}

function LifecycleActions({
  instance,
  onTerminate,
}: {
  instance: InstanceRow;
  onTerminate: () => void;
}) {
  const start = useStartInstances();
  const stop = useStopInstances();
  const reboot = useRebootInstances();
  const canStart = instance.state === "stopped";
  const canStop = instance.state === "running";
  const canReboot = instance.state === "running";

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        disabled={!canStart}
        onClick={() => {
          start.mutate([instance.id], {
            onSuccess: () =>
              toast.success("Starting", {
                description: `${instance.id} is starting.`,
              }),
            onError: (err) => toastError(err),
          });
        }}
      >
        <Play className="size-3.5" />
        Start
      </Button>
      <Button
        variant="outline"
        size="sm"
        disabled={!canStop}
        onClick={() => {
          stop.mutate([instance.id], {
            onSuccess: () =>
              toast.success("Stopping", {
                description: `${instance.id} is stopping.`,
              }),
            onError: (err) => toastError(err),
          });
        }}
      >
        <Pause className="size-3.5" />
        Stop
      </Button>
      <Button
        variant="outline"
        size="sm"
        disabled={!canReboot}
        onClick={() => {
          reboot.mutate([instance.id], {
            onSuccess: () =>
              toast.success("Rebooting", {
                description: `${instance.id} is rebooting.`,
              }),
            onError: (err) => toastError(err),
          });
        }}
      >
        <RotateCw className="size-3.5" />
        Reboot
      </Button>
      <Button variant="destructive" size="sm" onClick={onTerminate}>
        <Trash2 className="size-3.5" />
        Terminate
      </Button>
    </>
  );
}

function OverviewTab({ instance }: { instance: InstanceRow }) {
  const fields = [
    { label: "Instance ID", value: instance.id },
    { label: "State", value: instance.state },
    { label: "Instance type", value: instance.type },
    {
      label: "AMI",
      value: `${amiLabel(instance.ami)} (${instance.ami})`,
    },
    {
      label: "Launch time",
      value: instance.launchTime?.toLocaleString() ?? "—",
    },
    { label: "Availability Zone", value: instance.az ?? "—" },
    { label: "Public IP", value: instance.publicIp ?? "—" },
    { label: "Private IP", value: instance.privateIp ?? "—" },
    { label: "Key pair", value: instance.keyName ?? "—" },
    { label: "VPC", value: instance.vpcId ?? "—" },
    { label: "Subnet", value: instance.subnetId ?? "—" },
  ];

  return (
    <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
      {fields.map((f) => (
        <div
          key={f.label}
          className="rounded-[10px] border border-[color:var(--border-soft)] bg-[color:var(--surface)] px-3.5 py-2.5"
        >
          <span className="text-[10.5px] font-medium uppercase tracking-[0.05em] text-[color:var(--text-muted)]">
            {f.label}
          </span>
          <div className="mt-0.5 font-mono text-[13.5px] text-[color:var(--text)]">
            {f.value}
          </div>
        </div>
      ))}
    </div>
  );
}

function NetworkTab({ instance }: { instance: InstanceRow }) {
  return (
    <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
      {[
        { label: "VPC", value: instance.vpcId ?? "—" },
        { label: "Subnet", value: instance.subnetId ?? "—" },
        { label: "Availability Zone", value: instance.az ?? "—" },
        { label: "Public IP", value: instance.publicIp ?? "—" },
        { label: "Private IP", value: instance.privateIp ?? "—" },
        {
          label: "Route info",
          value:
            "Floci seeds a default VPC with internet gateway and route table automatically.",
        },
      ].map((f) => (
        <div
          key={f.label}
          className="rounded-[10px] border border-[color:var(--border-soft)] bg-[color:var(--surface)] px-3.5 py-2.5"
        >
          <span className="text-[10.5px] font-medium uppercase tracking-[0.05em] text-[color:var(--text-muted)]">
            {f.label}
          </span>
          <div className="mt-0.5 font-mono text-[13.5px] text-[color:var(--text)]">
            {f.value}
          </div>
        </div>
      ))}
    </div>
  );
}

function SecurityTab({ instance }: { instance: InstanceRow }) {
  const { data: sgs } = useSecurityGroups();
  const attached = useMemo(
    () =>
      instance.securityGroups
        .map((sg) => ({
          ...sg,
          full: sgs?.find((s) => s.id === sg.id),
        }))
        .filter(Boolean),
    [instance.securityGroups, sgs],
  );

  return (
    <div className="flex flex-col gap-4">
      <div className="rounded-[10px] border border-[color:var(--border-soft)] bg-[color:var(--surface)] p-3.5">
        <div className="flex items-center gap-2 text-[13px] font-medium text-[color:var(--text-1)]">
          <AlertTriangle className="size-3.5 text-[color:var(--warn)]" />
          Security-group rules are stored and returned by Floci but not
          network-enforced.
        </div>
        <p className="mt-1 text-[12px] text-[color:var(--text-muted)]">
          Docker bridge networking handles routing. The rules below are what
          Floci knows about — they don&apos;t act as firewall rules.
        </p>
      </div>
      {attached.length === 0 ? (
        <p className="text-[13px] text-[color:var(--text-muted)]">
          No security groups attached.
        </p>
      ) : (
        attached.map((sg) => (
          <div
            key={sg.id}
            className="rounded-[10px] border border-[color:var(--border-soft)] bg-[color:var(--surface)] p-3.5"
          >
            <div className="flex items-center gap-2">
              <span className="font-mono text-[13.5px] text-[color:var(--text)]">
                {sg.id}
              </span>
              <span className="text-[13px] text-[color:var(--text-muted)]">
                {sg.name}
              </span>
              {sg.full?.description && (
                <span className="text-[12px] text-[color:var(--text-faint)]">
                  {sg.full.description}
                </span>
              )}
            </div>
          </div>
        ))
      )}
    </div>
  );
}

function ConsoleTab() {
  return (
    <EmptyState
      icon={Terminal}
      title="Console output unavailable"
      description="Floci does not implement GetConsoleOutput. The console output you would see on real AWS is not available here because Floci's EC2 runs Docker containers, not hypervisors."
      size="inline"
    />
  );
}

function TagsTab({ instance }: { instance: InstanceRow }) {
  const [editing, setEditing] = useState(false);
  const [newKey, setNewKey] = useState("");
  const [newValue, setNewValue] = useState("");
  const createTags = useCreateTags();
  const deleteTags = useDeleteTags();

  const addTag = () => {
    if (!newKey.trim()) return;
    const existing = instance.tags.find((t) => t.Key === newKey.trim());
    const next = existing
      ? instance.tags.map((t) =>
          t.Key === newKey.trim()
            ? { Key: newKey.trim(), Value: newValue }
            : t,
        )
      : [...instance.tags, { Key: newKey.trim(), Value: newValue }];
    createTags.mutate(
      { id: instance.id, tags: next },
      {
        onSuccess: () => {
          setNewKey("");
          setNewValue("");
          setEditing(false);
        },
        onError: (err) => toastError(err),
      },
    );
  };

  const removeTag = (tag: Tag) => {
    deleteTags.mutate(
      { id: instance.id, tags: [tag] },
      { onError: (err) => toastError(err) },
    );
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={() => setEditing((e) => !e)}
        >
          {editing ? (
            <X className="size-3.5" />
          ) : (
            <Plus className="size-3.5" />
          )}
          {editing ? "Cancel" : "Add tag"}
        </Button>
      </div>
      {editing && (
        <div className="flex items-center gap-2">
          <Input
            placeholder="Key"
            value={newKey}
            onChange={(e) => setNewKey(e.target.value)}
            className="w-48"
          />
          <Input
            placeholder="Value"
            value={newValue}
            onChange={(e) => setNewValue(e.target.value)}
            className="w-48"
          />
          <Button
            size="sm"
            onClick={addTag}
            disabled={!newKey.trim() || createTags.isPending}
          >
            Save
          </Button>
        </div>
      )}
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {instance.tags.length === 0 ? (
          <p className="text-[13px] text-[color:var(--text-muted)]">No tags.</p>
        ) : (
          instance.tags.map((t) => (
            <div
              key={t.Key}
              className="flex items-center gap-2 rounded-[8px] border border-[color:var(--border-soft)] bg-[color:var(--surface-2)] px-3 py-2"
            >
              <TagIcon className="size-3 text-[color:var(--text-muted)]" />
              <span className="text-[12.5px] font-medium text-[color:var(--text-1)]">
                {t.Key}
              </span>
              <span className="text-[12.5px] text-[color:var(--text)]">
                {t.Value}
              </span>
              <button
                type="button"
                onClick={() => removeTag(t)}
                className="ml-auto text-[color:var(--text-faint)] hover:text-[color:var(--err)]"
              >
                <X className="size-3" />
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

function InternalsTab({ instance }: { instance: InstanceRow }) {
  const amiEntry = AMI_BY_ID.get(instance.ami);
  return (
    <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
      {[
        {
          label: "AMI → Docker image",
          value: amiEntry
            ? amiEntry.image
            : "Unknown AMI (Floci would default to Amazon Linux 2023)",
        },
        {
          label: "Cold start note",
          value:
            "Floci's RunInstances typically takes 1–5 seconds to reach running, depending on image pull time.",
        },
        {
          label: "Instance type note",
          value:
            "Instance types are cosmetic in Floci — no CPU or memory limits are currently enforced.",
        },
        { label: "IMDS port", value: "9169 (IMDSv1 + IMDSv2 compatible)" },
      ].map((f) => (
        <div
          key={f.label}
          className="rounded-[10px] border border-[color:var(--border-soft)] bg-[color:var(--surface)] px-3.5 py-2.5"
        >
          <span className="text-[10.5px] font-medium uppercase tracking-[0.05em] text-[color:var(--text-muted)]">
            {f.label}
          </span>
          <div className="mt-0.5 text-[13.5px] text-[color:var(--text)]">
            {f.value}
          </div>
        </div>
      ))}
    </div>
  );
}
