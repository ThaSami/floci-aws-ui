"use client";

import { useState } from "react";
import { Check, ChevronDown, Copy, KeyRound, Settings2, Timer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { type QueueRow } from "@/lib/hooks/use-queues";
import { cn } from "@/lib/utils";

function fmtDuration(sec: number): string {
  if (!Number.isFinite(sec) || sec <= 0) return "—";
  const d = Math.floor(sec / 86400);
  const h = Math.floor((sec % 86400) / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  const parts = [];
  if (d > 0) parts.push(`${d}d`);
  if (h > 0) parts.push(`${h}h`);
  if (m > 0) parts.push(`${m}m`);
  if (s > 0 && d === 0 && h === 0) parts.push(`${s}s`);
  return parts.join(" ") || `${sec}s`;
}

function fmtBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "—";
  if (bytes >= 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  if (bytes >= 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${bytes} B`;
}

function fmtTs(secs: string | undefined): string {
  if (!secs) return "—";
  const n = Number(secs);
  if (!Number.isFinite(n) || n <= 0) return "—";
  return new Date(n * 1000).toLocaleString();
}

export function QueueAttributes({ queue }: { queue: QueueRow }) {
  const [open, setOpen] = useState(false);
  const raw = queue.raw;

  const sections: Array<{
    icon: typeof Timer;
    title: string;
    rows: Array<[label: string, value: React.ReactNode]>;
  }> = [
    {
      icon: Timer,
      title: "Limits & timing",
      rows: [
        ["VisibilityTimeout", fmtDuration(Number(raw.VisibilityTimeout ?? 0))],
        [
          "MessageRetentionPeriod",
          fmtDuration(Number(raw.MessageRetentionPeriod ?? 0)),
        ],
        ["MaximumMessageSize", fmtBytes(Number(raw.MaximumMessageSize ?? 0))],
        ["DelaySeconds", `${raw.DelaySeconds ?? "0"} s`],
        [
          "ReceiveMessageWaitTimeSeconds",
          `${raw.ReceiveMessageWaitTimeSeconds ?? "0"} s`,
        ],
      ],
    },
    {
      icon: Settings2,
      title: "Type & dedup",
      rows: [
        ["FifoQueue", raw.FifoQueue ?? "false"],
        ["ContentBasedDeduplication", raw.ContentBasedDeduplication ?? "—"],
        [
          "DeduplicationScope",
          raw.DeduplicationScope ?? "—",
        ],
        [
          "FifoThroughputLimit",
          raw.FifoThroughputLimit ?? "—",
        ],
      ],
    },
    {
      icon: KeyRound,
      title: "Identity & encryption",
      rows: [
        [
          "QueueArn",
          <CopyableMono key="arn" value={raw.QueueArn ?? ""} />,
        ],
        ["CreatedTimestamp", fmtTs(raw.CreatedTimestamp)],
        ["LastModifiedTimestamp", fmtTs(raw.LastModifiedTimestamp)],
        ["KmsMasterKeyId", raw.KmsMasterKeyId ?? "—"],
        [
          "KmsDataKeyReusePeriodSeconds",
          raw.KmsDataKeyReusePeriodSeconds
            ? fmtDuration(Number(raw.KmsDataKeyReusePeriodSeconds))
            : "—",
        ],
        [
          "SqsManagedSseEnabled",
          raw.SqsManagedSseEnabled ?? "—",
        ],
      ],
    },
  ];

  return (
    <section className="rounded-[12px] border border-[color:var(--border-soft)] bg-[color:var(--surface)] shadow-[var(--shadow-1)]">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left"
        aria-expanded={open}
      >
        <div className="flex items-center gap-2 text-[12.5px] font-semibold text-[color:var(--text)]">
          <Settings2 className="size-3.5 text-[color:var(--accent)]" />
          Queue attributes
          <span className="text-[11px] font-normal text-[color:var(--text-muted)]">
            {Object.keys(raw).length} fields
          </span>
        </div>
        <ChevronDown
          className={cn(
            "size-3.5 text-[color:var(--text-muted)] transition-transform",
            open && "rotate-180",
          )}
        />
      </button>

      {open && (
        <div className="grid grid-cols-1 gap-px border-t border-[color:var(--border-soft)] bg-[color:var(--border-soft)] md:grid-cols-3">
          {sections.map(({ icon: Icon, title, rows }) => (
            <div key={title} className="bg-[color:var(--surface)] p-4">
              <h3 className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.04em] text-[color:var(--text-muted)]">
                <Icon className="size-3" />
                {title}
              </h3>
              <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1.5 text-[11.5px]">
                {rows.map(([label, value]) => (
                  <div key={label} className="contents">
                    <dt className="text-[color:var(--text-muted)]">{label}</dt>
                    <dd className="break-all text-right font-mono text-[color:var(--text-1)]">
                      {value}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

function CopyableMono({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);
  if (!value) return <>—</>;
  return (
    <Button
      variant="ghost"
      size="sm"
      className="-mx-1 -my-1 h-auto px-1 py-0.5 font-mono text-[11px] font-normal text-[color:var(--text-1)] hover:bg-[color:var(--surface-2)]"
      onClick={() => {
        void navigator.clipboard.writeText(value);
        setCopied(true);
        setTimeout(() => setCopied(false), 1200);
      }}
      title={value}
    >
      {copied ? (
        <Check className="size-3 text-[color:var(--ok)]" />
      ) : (
        <Copy className="size-3 opacity-60" />
      )}
      <span className="break-all">{value}</span>
    </Button>
  );
}
