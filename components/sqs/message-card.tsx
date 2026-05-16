"use client";

import { useEffect, useMemo, useState } from "react";
import { Check, Copy, RotateCcw, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { type ReceivedMessage } from "@/lib/hooks/use-messages";
import { cn } from "@/lib/utils";

function detectFormat(body: string): "json" | "xml" | "text" {
  const t = body.trim();
  if (t.startsWith("{") || t.startsWith("[")) {
    try {
      JSON.parse(t);
      return "json";
    } catch {}
  }
  if (t.startsWith("<")) return "xml";
  return "text";
}

function prettyBody(body: string, format: "json" | "xml" | "text"): string {
  if (format !== "json") return body;
  try {
    return JSON.stringify(JSON.parse(body), null, 2);
  } catch {
    return body;
  }
}

function fmtAbs(d: number): string {
  return new Date(d).toLocaleTimeString(undefined, {
    hour12: false,
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

export function MessageCard({
  msg,
  onDelete,
  onReturn,
  deleting,
  returning,
  removed,
}: {
  msg: ReceivedMessage;
  onDelete: () => void;
  onReturn: () => void;
  deleting: boolean;
  returning: boolean;
  removed: boolean;
}) {
  const [copied, setCopied] = useState(false);
  const format = useMemo(() => detectFormat(msg.body), [msg.body]);
  const body = useMemo(() => prettyBody(msg.body, format), [msg.body, format]);
  const [now, setNow] = useState(() => Date.now());

  // Tick every 500 ms while the visibility window is open.
  useEffect(() => {
    if (removed) return;
    const id = window.setInterval(() => setNow(Date.now()), 500);
    return () => window.clearInterval(id);
  }, [removed]);

  const expiresAt = msg.receivedAt + msg.visibilityTimeoutSec * 1000;
  const remainingMs = Math.max(0, expiresAt - now);
  const remainingSec = Math.ceil(remainingMs / 1000);
  const totalMs = Math.max(1, msg.visibilityTimeoutSec * 1000);
  const fraction = Math.min(1, Math.max(0, remainingMs / totalMs));
  const expired = remainingMs <= 0;
  const peek = msg.visibilityTimeoutSec === 0;

  const sentTimestampMs = Number(msg.attributes.SentTimestamp ?? 0);
  const sentLabel = Number.isFinite(sentTimestampMs) && sentTimestampMs > 0
    ? fmtAbs(sentTimestampMs)
    : "—";
  const receiveCount = msg.attributes.ApproximateReceiveCount;
  const senderId = msg.attributes.SenderId;

  const copyId = () => {
    void navigator.clipboard.writeText(msg.messageId);
    setCopied(true);
    setTimeout(() => setCopied(false), 1200);
  };

  return (
    <article
      className={cn(
        "flex flex-col rounded-[10px] border bg-[color:var(--surface)] transition-opacity",
        removed
          ? "border-[color:var(--border-soft)] opacity-50"
          : "border-[color:var(--border-soft)]",
      )}
    >
      <header className="flex items-center gap-2 border-b border-[color:var(--border-soft)] bg-[color:var(--surface-2)] px-3 py-1.5">
        <button
          type="button"
          onClick={copyId}
          className="group inline-flex items-center gap-1 rounded-[4px] px-1 py-0.5 font-mono text-[11px] text-[color:var(--text-muted)] transition-colors hover:bg-[color:var(--surface-3)] hover:text-[color:var(--text-1)]"
          title={msg.messageId}
        >
          {copied ? (
            <Check className="size-3 text-[color:var(--ok)]" />
          ) : (
            <Copy className="size-3 opacity-0 transition-opacity group-hover:opacity-100" />
          )}
          {msg.messageId.slice(0, 8)}…
        </button>
        <span className="inline-flex h-[18px] items-center rounded-[3px] bg-[color:var(--surface-3)] px-1.5 font-mono text-[10px] uppercase tracking-[0.04em] text-[color:var(--text-muted)]">
          {format}
        </span>
        <span className="ml-auto inline-flex items-center gap-3 text-[11px] text-[color:var(--text-muted)] tabular-nums">
          <span title="Approximate receive count">
            recv{" "}
            <b className="font-semibold text-[color:var(--text)]">
              {receiveCount ?? "—"}
            </b>
          </span>
          <span title="SentTimestamp">{sentLabel}</span>
        </span>
      </header>

      <pre className="m-0 max-h-[220px] overflow-auto bg-[color:var(--bg-sunken)] px-3 py-2 font-mono text-[12px] leading-[1.55] text-[color:var(--text)]">
        {body}
      </pre>

      {Object.keys(msg.messageAttributes).length > 0 && (
        <details className="border-t border-[color:var(--border-soft)] open:bg-[color:var(--surface-2)]">
          <summary className="cursor-pointer list-none px-3 py-1.5 text-[11px] font-medium text-[color:var(--text-muted)] hover:text-[color:var(--text-1)]">
            {Object.keys(msg.messageAttributes).length} message attribute
            {Object.keys(msg.messageAttributes).length === 1 ? "" : "s"}
          </summary>
          <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 border-t border-[color:var(--border-soft)] bg-[color:var(--surface)] px-3 py-2 text-[11.5px] font-mono">
            {Object.entries(msg.messageAttributes).map(([k, v]) => (
              <div key={k} className="contents">
                <dt className="text-[color:var(--text-muted)]">{k}</dt>
                <dd className="break-all text-[color:var(--text-1)]">
                  {v.stringValue ?? ""}{" "}
                  <span className="text-[color:var(--text-faint)]">
                    ({v.dataType})
                  </span>
                </dd>
              </div>
            ))}
          </dl>
        </details>
      )}

      <footer className="flex items-center justify-between gap-2 border-t border-[color:var(--border-soft)] px-3 py-1.5">
        {removed ? (
          <span className="text-[11px] text-[color:var(--text-muted)]">
            Deleted — gone from the queue.
          </span>
        ) : peek ? (
          <span className="inline-flex items-center gap-1.5 text-[11px] text-[color:var(--text-muted)]">
            <span className="size-1.5 rounded-full bg-[color:var(--ok)]" />
            Peek mode — visible to other consumers immediately.
          </span>
        ) : (
          <div className="flex min-w-0 flex-1 items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] tabular-nums">
              <span
                className={cn(
                  "size-1.5 rounded-full",
                  expired
                    ? "bg-[color:var(--ok)]"
                    : "bg-[color:var(--warn)] [animation:fci-pulse_1.4s_ease-in-out_infinite]",
                )}
              />
              {expired ? (
                <span className="text-[color:var(--text-muted)]">
                  Visible to other consumers again
                </span>
              ) : (
                <span className="text-[color:var(--text-1)]">
                  Invisible for{" "}
                  <b className="font-semibold text-[color:var(--text)]">
                    {remainingSec}s
                  </b>
                </span>
              )}
            </span>
            <div
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(fraction * 100)}
              className="h-1 max-w-[140px] flex-1 overflow-hidden rounded-full bg-[color:var(--surface-3)]"
            >
              <div
                className="h-full rounded-full bg-[color:var(--warn)] transition-[width] duration-500 ease-linear"
                style={{ width: `${fraction * 100}%` }}
              />
            </div>
          </div>
        )}
        <div className="flex items-center gap-1">
          {!removed && !peek && (
            <Button
              variant="ghost"
              size="sm"
              onClick={onReturn}
              disabled={returning || expired}
              title={
                expired
                  ? "Already visible again"
                  : "Make immediately visible to other consumers"
              }
            >
              <RotateCcw className="size-3.5" />
              Return
            </Button>
          )}
          <Button
            variant="ghost"
            size="sm"
            onClick={onDelete}
            disabled={deleting || removed}
          >
            <Trash2 className="size-3.5" />
            {deleting ? "Deleting…" : "Delete"}
          </Button>
        </div>
      </footer>
      {senderId && (
        <div className="border-t border-[color:var(--border-soft)] bg-[color:var(--surface-2)] px-3 py-1 text-[10.5px] font-mono text-[color:var(--text-faint)]">
          sender · {senderId}
        </div>
      )}
    </article>
  );
}
