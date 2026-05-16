"use client";

import { AlertTriangle, Check, Upload, X } from "lucide-react";
import type { UploadItem } from "@/lib/hooks/use-uploads";
import { fmtBytes } from "@/lib/s3-helpers";
import { cn } from "@/lib/utils";

export function UploadProgress({
  uploads,
  onDismiss,
}: {
  uploads: UploadItem[];
  onDismiss: (id: string) => void;
}) {
  if (uploads.length === 0) return null;

  return (
    <div className="flex flex-col gap-1.5 rounded-[10px] border border-[color:var(--accent-soft-border)] bg-[color:var(--accent-soft)] px-3 py-2.5">
      {uploads.map((u) => {
        const pct =
          u.total > 0 ? Math.min(100, Math.round((u.loaded / u.total) * 100)) : 0;
        const isDone = u.status === "done";
        const isError = u.status === "error";
        return (
          <div key={u.id} className="flex items-center gap-3">
            <span className="grid size-7 shrink-0 place-items-center rounded-[6px] bg-[color:var(--elevated)] text-[color:var(--accent)]">
              {isError ? (
                <AlertTriangle className="size-3.5 text-[color:var(--err)]" />
              ) : isDone ? (
                <Check className="size-3.5 text-[color:var(--ok)]" />
              ) : (
                <Upload className="size-3.5" />
              )}
            </span>
            <div className="flex-1 min-w-0">
              <div className="flex items-baseline justify-between gap-2">
                <span className="truncate font-mono text-[12px] text-[color:var(--text)]">
                  {u.key}
                </span>
                <span className="shrink-0 tabular-nums text-[11px] text-[color:var(--text-muted)]">
                  {isError ? (
                    <span className="text-[color:var(--err)]">failed</span>
                  ) : isDone ? (
                    <>{fmtBytes(u.total)}</>
                  ) : (
                    <>
                      <b className="font-semibold text-[color:var(--text-1)]">{pct}%</b>{" "}
                      · {fmtBytes(u.total)}
                    </>
                  )}
                </span>
              </div>
              <div className="mt-1 h-[3px] overflow-hidden rounded-full bg-[color:var(--surface-3)]">
                <div
                  className={cn(
                    "h-full transition-[width] duration-150 ease-out",
                    isError
                      ? "bg-[color:var(--err)]"
                      : "bg-[color:var(--accent)]",
                  )}
                  style={{ width: `${isError ? 100 : pct}%` }}
                />
              </div>
              {isError && u.error && (
                <p className="mt-1 truncate text-[11px] text-[color:var(--err)]">
                  {u.error}
                </p>
              )}
            </div>
            {(isDone || isError) && (
              <button
                type="button"
                onClick={() => onDismiss(u.id)}
                aria-label="Dismiss"
                className="shrink-0 text-[color:var(--text-faint)] transition-colors hover:text-[color:var(--text-1)]"
              >
                <X className="size-3.5" />
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
}
