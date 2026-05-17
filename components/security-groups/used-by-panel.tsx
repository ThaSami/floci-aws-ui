"use client";

import { Server } from "lucide-react";
import { useUsedByInstances } from "@/lib/hooks/use-used-by-instances";
import { cn } from "@/lib/utils";

/**
 * "Used by N instances" panel for a security group's detail page.
 *
 * Reads via DescribeInstances directly — does not depend on the EC2 UI
 * branch having shipped. If the request fails for any reason (Floci
 * unreachable, EC2 endpoint not initialized yet), renders the same empty
 * state. Future-clickable instance IDs once the EC2 UI lands; tracked in
 * IDEAS.md.
 */
export function UsedByPanel({ sgId }: { sgId: string }) {
  const { data, isPending, isError } = useUsedByInstances(sgId);
  const instances = isError ? [] : (data ?? []);

  return (
    <section>
      <div className="mb-2.5 flex items-baseline gap-2">
        <h2 className="text-[14px] font-semibold tracking-[-0.01em] text-[color:var(--text)]">
          Used by
        </h2>
        <span className="text-[11.5px] text-[color:var(--text-muted)] tabular-nums">
          {isPending ? "—" : instances.length}
        </span>
      </div>
      <div className="overflow-hidden rounded-[12px] border border-[color:var(--border-soft)] bg-[color:var(--surface)] shadow-[var(--shadow-1)]">
        {isPending ? (
          <div className="px-[var(--row-pad-x)] py-6 text-center text-[12.5px] text-[color:var(--text-muted)]">
            Checking instances…
          </div>
        ) : instances.length === 0 ? (
          <div className="px-[var(--row-pad-x)] py-8 text-center text-[13px] text-[color:var(--text-muted)]">
            No instances using this group yet.{" "}
            <span className="text-[color:var(--text-faint)]">
              EC2 routes land in a separate branch — once they ship, instance IDs here
              become clickable.
            </span>
          </div>
        ) : (
          <ul className="divide-y divide-[color:var(--border-soft)]">
            {instances.map((i) => (
              <li
                key={i.id}
                className="flex items-center gap-3 px-[var(--row-pad-x)]"
                style={{ height: "var(--row-h)" }}
              >
                <Server className="size-3.5 text-[color:var(--text-muted)]" />
                <span className="font-mono text-[12.5px] text-[color:var(--text)]">
                  {i.id}
                </span>
                {i.name && (
                  <span className="text-[12.5px] text-[color:var(--text-muted)]">
                    {i.name}
                  </span>
                )}
                <span
                  className={cn(
                    "ml-auto inline-flex items-center gap-1 rounded-[4px] border border-[color:var(--border-soft)] bg-[color:var(--surface-3)] px-1.5 py-0.5 text-[10.5px] font-semibold uppercase tracking-[0.04em]",
                    i.state === "running"
                      ? "text-[color:color-mix(in_oklab,var(--ok)_55%,var(--text))]"
                      : "text-[color:var(--text-muted)]",
                  )}
                >
                  <span
                    className={cn(
                      "size-1.5 rounded-full",
                      i.state === "running"
                        ? "bg-[color:var(--ok)]"
                        : "bg-[color:var(--text-faint)]",
                    )}
                  />
                  {i.state}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
