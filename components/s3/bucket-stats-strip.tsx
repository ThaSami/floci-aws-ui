"use client";

import { Eye, EyeOff, History, Lock, ShieldCheck, ShieldOff, Unlock } from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useBucketStats } from "@/lib/hooks/use-bucket-stats";
import { fmtBytes } from "@/lib/s3-helpers";
import { cn } from "@/lib/utils";

export function BucketStatsStrip({
  bucket,
  createdAt,
}: {
  bucket: string;
  createdAt?: Date;
}) {
  const { data, isPending } = useBucketStats(bucket);

  return (
    <div className="flex flex-wrap items-stretch gap-x-7 gap-y-3 rounded-[12px] border border-[color:var(--border-soft)] bg-[color:var(--surface)] px-4 py-3 shadow-[var(--shadow-1)]">
      <Stat label="Objects">
        <span className="font-mono tabular-nums text-[color:var(--text)] font-semibold">
          {isPending
            ? "…"
            : (data?.objectCount ?? 0).toLocaleString() + (data?.truncated ? "+" : "")}
        </span>
      </Stat>
      <Stat label="Size">
        <span className="font-mono tabular-nums text-[color:var(--text)] font-semibold">
          {isPending ? "…" : fmtBytes(data?.totalSize ?? 0) + (data?.truncated ? "+" : "")}
        </span>
      </Stat>
      <Stat label="Versioning">
        {(() => {
          const v = data?.versioning ?? "Disabled";
          const enabled = v === "Enabled";
          return (
            <span className="inline-flex items-center gap-1.5 text-[color:var(--text)]">
              <History
                className={cn(
                  "size-3.5",
                  enabled ? "text-[color:var(--ok)]" : "text-[color:var(--text-muted)]",
                )}
              />
              <span>{v}</span>
            </span>
          );
        })()}
      </Stat>
      <Stat label="Encryption">
        {(() => {
          const e = data?.encryption ?? { enabled: false };
          return (
            <span className="inline-flex items-center gap-1.5 text-[color:var(--text)]">
              {e.enabled ? (
                <ShieldCheck className="size-3.5 text-[color:var(--ok)]" />
              ) : (
                <ShieldOff className="size-3.5 text-[color:var(--text-muted)]" />
              )}
              <span>{e.enabled ? (e.algorithm ?? "Enabled") : "Disabled"}</span>
            </span>
          );
        })()}
      </Stat>
      <Stat label="Public access">
        {(() => {
          const p = data?.publicAccess ?? { blocked: false, configured: false };
          const tone = p.blocked
            ? "ok"
            : p.configured
              ? "warn"
              : "muted";
          const Icon = p.blocked ? Lock : p.configured ? Unlock : Eye;
          const FallbackIcon = !p.configured ? EyeOff : null;
          const text = p.blocked
            ? "Blocked"
            : p.configured
              ? "Allowed"
              : "Unconfigured";
          return (
            <Tooltip>
              <TooltipTrigger
                render={
                  <span className="inline-flex items-center gap-1.5 text-[color:var(--text)]">
                    {FallbackIcon ? (
                      <FallbackIcon className="size-3.5 text-[color:var(--text-muted)]" />
                    ) : (
                      <Icon
                        className={cn(
                          "size-3.5",
                          tone === "ok" && "text-[color:var(--ok)]",
                          tone === "warn" && "text-[color:var(--warn)]",
                        )}
                      />
                    )}
                    <span>{text}</span>
                  </span>
                }
              />
              <TooltipContent side="bottom">
                {p.configured
                  ? p.blocked
                    ? "GetPublicAccessBlock — all 4 flags set"
                    : "Public access block exists but not all flags are set"
                  : "Bucket has no PublicAccessBlock configuration — Floci defaults to private."}
              </TooltipContent>
            </Tooltip>
          );
        })()}
      </Stat>
      <div className="ml-auto">
        <Stat label="Created" align="right">
          <span className="text-[color:var(--text)] tabular-nums">
            {createdAt
              ? createdAt.toLocaleDateString(undefined, {
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                })
              : "—"}
          </span>
        </Stat>
      </div>
    </div>
  );
}

function Stat({
  label,
  children,
  align = "left",
}: {
  label: string;
  children: React.ReactNode;
  align?: "left" | "right";
}) {
  return (
    <div className={cn("flex flex-col gap-1", align === "right" && "items-end text-right")}>
      <span className="text-[10.5px] font-medium uppercase tracking-[0.06em] text-[color:var(--text-muted)]">
        {label}
      </span>
      <span className="text-[13px] font-medium leading-none">{children}</span>
    </div>
  );
}
