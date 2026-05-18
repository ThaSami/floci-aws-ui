"use client";

import Link from "next/link";
import { ArrowDown, ArrowUp, Plus, Shield, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  formatPortRange,
  formatProtocol,
  type RuleDirection,
  type RuleSource,
  type SgRule,
} from "@/lib/hooks/use-security-group-detail";
import { cn } from "@/lib/utils";

function isInternetSource(s: RuleSource): boolean {
  return (
    (s.kind === "cidr-v4" && s.value === "0.0.0.0/0") ||
    (s.kind === "cidr-v6" && s.value === "::/0")
  );
}

export function SgRuleTable({
  direction,
  rules,
  onAddRule,
  onRevoke,
}: {
  direction: RuleDirection;
  rules: SgRule[];
  onAddRule?: () => void;
  onRevoke?: (rule: SgRule) => void;
}) {
  const isInbound = direction === "inbound";
  const DirectionIcon = isInbound ? ArrowDown : ArrowUp;

  return (
    <section>
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <div className="flex items-baseline gap-2">
          <h2 className="text-[14px] font-semibold tracking-[-0.01em] text-[color:var(--text)]">
            {isInbound ? "Inbound rules" : "Outbound rules"}
          </h2>
          <span className="text-[11.5px] text-[color:var(--text-muted)] tabular-nums">
            {rules.length}
          </span>
        </div>
        {onAddRule && (
          <Button variant="ghost" size="sm" onClick={onAddRule}>
            <Plus className="size-3.5" />
            Add rule
          </Button>
        )}
      </div>
      <div className="overflow-hidden rounded-[12px] border border-[color:var(--border-soft)] bg-[color:var(--surface)] shadow-[var(--shadow-1)]">
        {rules.length === 0 ? (
          <div className="px-[var(--row-pad-x)] py-8 text-center text-[13px] text-[color:var(--text-muted)]">
            No {isInbound ? "inbound" : "outbound"} rules.{" "}
            {onAddRule ? (
              <button
                type="button"
                onClick={onAddRule}
                className="text-[color:var(--accent-text)] hover:underline"
              >
                Add your first {isInbound ? "inbound" : "outbound"} rule
              </button>
            ) : null}
          </div>
        ) : (
          <table className="w-full border-collapse">
            <thead>
              <tr>
                <Th>Protocol</Th>
                <Th>Ports</Th>
                <Th>Source</Th>
                <Th>Description</Th>
                <Th align="right">Enforcement</Th>
                <th className="border-b border-[color:var(--border-soft)] bg-[color:var(--surface-2)]" />
              </tr>
            </thead>
            <tbody>
              {rules.map((r) => {
                const proto = formatProtocol(r.protocol);
                const internet = isInternetSource(r.source);
                return (
                  <tr
                    key={r.key}
                    className={cn(
                      "group/row relative border-b border-[color:var(--border-soft)] transition-colors last:border-b-0 hover:bg-[color:var(--surface-2)]",
                      internet && "before:absolute before:left-0 before:top-0 before:h-full before:w-[3px] before:bg-[color:var(--warn)] before:content-['']",
                    )}
                    style={{ height: "var(--row-h)" }}
                  >
                    <td className="px-[var(--row-pad-x)]">
                      <div className="flex items-center gap-2">
                        <DirectionIcon
                          className={cn(
                            "size-3 shrink-0",
                            isInbound
                              ? "text-[color:var(--info)]"
                              : "text-[color:color-mix(in_oklab,var(--warn)_55%,var(--text))]",
                          )}
                          aria-hidden
                        />
                        <span className="fci-proto" data-p={proto.key}>
                          {proto.label}
                        </span>
                      </div>
                    </td>
                    <td className="px-[var(--row-pad-x)] font-mono text-[12.5px] tabular-nums text-[color:var(--text-1)]">
                      {formatPortRange(r)}
                    </td>
                    <td className="px-[var(--row-pad-x)] font-mono text-[12.5px] text-[color:var(--text-muted)]">
                      <SourceCell source={r.source} />
                    </td>
                    <td className="px-[var(--row-pad-x)] text-[12.5px] text-[color:var(--text-muted)]">
                      <span className="line-clamp-1 max-w-[32ch]">
                        {r.description ?? <span className="text-[color:var(--text-faint)]">—</span>}
                      </span>
                    </td>
                    <td className="px-[var(--row-pad-x)] text-right">
                      <ApiOnlyPill />
                    </td>
                    <td className="px-2.5 text-right">
                      {onRevoke && (
                        <span className="inline-flex translate-x-1 items-center opacity-0 transition-all group-hover/row:translate-x-0 group-hover/row:opacity-100">
                          <Tooltip>
                            <TooltipTrigger
                              render={
                                <Button
                                  variant="ghost"
                                  size="icon-sm"
                                  aria-label="Revoke rule"
                                  onClick={() => onRevoke(r)}
                                >
                                  <Trash2 className="size-3.5" />
                                </Button>
                              }
                            />
                            <TooltipContent side="top">Revoke rule</TooltipContent>
                          </Tooltip>
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </section>
  );
}

function SourceCell({ source }: { source: RuleSource }) {
  switch (source.kind) {
    case "cidr-v4":
    case "cidr-v6":
      return <span>{source.value}</span>;
    case "sg":
      return (
        <Link
          href={`/security-groups?sg=${encodeURIComponent(source.groupId)}`}
          className="inline-flex items-center gap-1.5 hover:text-[color:var(--accent-text)]"
        >
          <Shield className="size-3 text-[color:var(--accent)]" />
          <span>{source.groupId}</span>
        </Link>
      );
    case "prefix-list":
      return <span>{source.prefixListId}</span>;
  }
}

function ApiOnlyPill() {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <span className="inline-flex items-center gap-1 rounded-[4px] border border-[color:color-mix(in_oklab,var(--warn)_25%,var(--border))] bg-[color:var(--warn-soft)] px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.04em] text-[color:color-mix(in_oklab,var(--warn)_55%,var(--text))]">
            <Shield className="size-2.5" />
            api-only
          </span>
        }
      />
      <TooltipContent side="left" className="max-w-[260px]">
        Floci stores SG rules but does not enforce them at the network level. Docker bridge
        networking handles traffic.
      </TooltipContent>
    </Tooltip>
  );
}

function Th({
  children,
  align = "left",
}: {
  children: React.ReactNode;
  align?: "left" | "right";
}) {
  return (
    <th
      className={cn(
        "border-b border-[color:var(--border-soft)] bg-[color:var(--surface-2)] px-[var(--row-pad-x)] py-2.5 text-[11px] font-medium uppercase tracking-[0.04em] text-[color:var(--text-muted)]",
        align === "right" ? "text-right" : "text-left",
      )}
    >
      {children}
    </th>
  );
}
