"use client";

import { useEffect, useState } from "react";
import { Sparkles } from "lucide-react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { useEndpoint } from "@/components/endpoint-provider";
import { useConnectionStatus } from "@/lib/hooks/use-connection-status";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

function isValidUrl(value: string): boolean {
  try {
    const u = new URL(value);
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
}

function fmtAge(ts?: number): string {
  if (!ts) return "—";
  const diff = Date.now() - ts;
  if (diff < 2_000) return "just now";
  if (diff < 60_000) return `${Math.round(diff / 1000)}s ago`;
  if (diff < 3_600_000) return `${Math.round(diff / 60_000)}m ago`;
  return `${Math.round(diff / 3_600_000)}h ago`;
}

export function ConnectionStatus() {
  const { displayEndpoint, setDisplayEndpoint } = useEndpoint();
  const { state, version, latencyMs, lastUpdated } = useConnectionStatus();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(displayEndpoint);

  useEffect(() => {
    setDraft(displayEndpoint);
  }, [displayEndpoint]);

  const tone =
    state === "connected" ? "ok" : state === "disconnected" ? "err" : "warn";

  const statusLabel =
    state === "connected"
      ? `Healthy${version ? ` · ${version}` : ""}`
      : state === "disconnected"
        ? "Can't reach Floci"
        : "Checking…";

  const commit = () => {
    if (!draft || draft === displayEndpoint) {
      setEditing(false);
      return;
    }
    if (!isValidUrl(draft)) {
      toast.error("Invalid URL", { description: "Endpoint must be http:// or https://" });
      setEditing(false);
      setDraft(displayEndpoint);
      return;
    }
    setDisplayEndpoint(draft);
    toast.success("Endpoint updated", { description: `Floci client will use ${draft}` });
    setEditing(false);
  };

  return (
    <Popover>
      <PopoverTrigger
        type="button"
        aria-label={statusLabel}
        className={cn(
          "group inline-flex h-[30px] items-center gap-2 rounded-[8px] border border-[color:var(--border)] bg-[color:var(--surface)] pl-2.5 pr-2 transition-colors",
          "hover:border-[color:var(--border-strong)] hover:bg-[color:var(--surface-2)]",
        )}
      >
        <span className="fci-dot" data-tone={tone} data-pulse={state === "connected" ? "1" : "0"} />
        {editing ? (
          <input
            autoFocus
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={commit}
            onKeyDown={(e) => {
              if (e.key === "Enter") commit();
              if (e.key === "Escape") {
                setDraft(displayEndpoint);
                setEditing(false);
              }
            }}
            onClick={(e) => e.stopPropagation()}
            className="h-[22px] w-[200px] rounded-[5px] border border-[color:var(--accent)] bg-[color:var(--surface)] px-1.5 font-mono text-[12px] font-medium text-[color:var(--text)] outline-none"
          />
        ) : (
          <span
            role="button"
            tabIndex={0}
            onClick={(e) => {
              e.stopPropagation();
              setEditing(true);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                e.stopPropagation();
                setEditing(true);
              }
            }}
            className="cursor-text font-mono text-[12px] font-medium text-[color:var(--text)]"
          >
            {displayEndpoint}
          </span>
        )}
        <span className="ml-0.5 hidden h-3 border-l border-[color:var(--border)] pl-2 text-[11.5px] tabular-nums text-[color:var(--text-muted)] md:inline-flex md:items-center">
          {/* On hover swap the latency reading for the brand brag. */}
          <span className="group-hover:hidden">
            {state === "connected" && latencyMs != null ? (
              <>
                <span className="font-semibold text-[color:var(--text-1)]">{latencyMs}</span>{" "}
                ms
              </>
            ) : state === "disconnected" ? (
              <span className="text-[color:var(--err)]">offline</span>
            ) : (
              "…"
            )}
          </span>
          <span className="hidden text-[color:var(--accent-text)] group-hover:inline">
            24 ms · 40 MB · free forever
          </span>
        </span>
      </PopoverTrigger>
      <PopoverContent align="end" sideOffset={8} className="w-[300px] p-3">
        <div className="flex flex-col gap-1.5">
          <Row k="Status" v={statusLabel} vClass={tone === "ok" ? "text-[color:var(--ok)]" : tone === "err" ? "text-[color:var(--err)]" : "text-[color:var(--warn)]"} />
          <Row
            k="Response time"
            v={latencyMs != null ? `${latencyMs} ms` : "—"}
          />
          <Row k="Version" v={version ?? "—"} />
          <Row k="Endpoint" v={displayEndpoint} mono />
          <Row k="Last check" v={fmtAge(lastUpdated)} muted />
        </div>
        <div className="my-2 h-px bg-[color:var(--border-soft)]" />
        <p className="flex items-center gap-1.5 text-[11.5px] text-[color:var(--text-muted)]">
          <Sparkles className="size-3 text-[color:var(--accent)]" />
          <span>
            Cold start <b className="font-semibold text-[color:var(--accent-text)]">24 ms</b> ·
            image <b className="font-semibold text-[color:var(--accent-text)]">40 MB</b> ·
            <b className="font-semibold text-[color:var(--accent-text)]"> free forever</b>
          </span>
        </p>
      </PopoverContent>
    </Popover>
  );
}

function Row({
  k,
  v,
  mono,
  muted,
  vClass,
}: {
  k: string;
  v: string;
  mono?: boolean;
  muted?: boolean;
  vClass?: string;
}) {
  return (
    <div className="flex items-center justify-between gap-3 py-[3px]">
      <span className="text-[11.5px] tracking-[0.02em] text-[color:var(--text-muted)]">
        {k}
      </span>
      <span
        className={cn(
          "max-w-[170px] truncate font-medium",
          mono ? "font-mono text-[12px]" : "text-[12px]",
          muted ? "text-[color:var(--text-muted)]" : "text-[color:var(--text)]",
          vClass,
        )}
      >
        {v}
      </span>
    </div>
  );
}
