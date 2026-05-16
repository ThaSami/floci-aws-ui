"use client";

import Link from "next/link";
import { ChevronRight, HardDrive } from "lucide-react";
import { cn } from "@/lib/utils";

interface Segment {
  label: string;
  /** Prefix to navigate to when clicked. `null` means current — not clickable. */
  prefix: string | null;
}

export function PathBreadcrumb({
  bucket,
  prefix,
}: {
  bucket: string;
  prefix: string;
}) {
  const parts = prefix
    ? prefix.replace(/\/+$/, "").split("/").filter(Boolean)
    : [];

  const segs: Segment[] = [
    { label: bucket, prefix: parts.length === 0 ? null : "" },
    ...parts.map((p, i) => ({
      label: p,
      prefix: i === parts.length - 1 ? null : parts.slice(0, i + 1).join("/") + "/",
    })),
  ];

  return (
    <nav
      aria-label="Path"
      className="flex flex-wrap items-center gap-0.5 rounded-[10px] border border-[color:var(--border-soft)] bg-[color:var(--bg-sunken)] px-2.5 py-1.5 font-mono text-[12.5px]"
    >
      <HardDrive className="mr-1.5 size-3.5 text-[color:var(--accent)]" />
      {segs.map((s, i) => {
        const isCurrent = s.prefix === null;
        const inner = (
          <span
            className={cn(
              "rounded-[5px] px-1.5 py-0.5",
              isCurrent
                ? "font-semibold text-[color:var(--accent-text)]"
                : "text-[color:var(--text-1)] transition-colors hover:bg-[color:var(--surface-2)] hover:text-[color:var(--text)]",
            )}
          >
            {s.label}
          </span>
        );
        return (
          <span key={i} className="inline-flex items-center gap-0.5">
            {i > 0 && (
              <ChevronRight
                className="size-3 text-[color:var(--text-faint)]"
                aria-hidden
              />
            )}
            {isCurrent ? (
              inner
            ) : (
              <Link
                href={
                  s.prefix === ""
                    ? `/s3?bucket=${encodeURIComponent(bucket)}`
                    : `/s3?bucket=${encodeURIComponent(bucket)}&prefix=${encodeURIComponent(s.prefix!)}`
                }
              >
                {inner}
              </Link>
            )}
          </span>
        );
      })}
    </nav>
  );
}
