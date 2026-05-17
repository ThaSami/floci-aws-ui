"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Copy,
  MoreHorizontal,
  Network,
  Search,
  Terminal,
  Trash2,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import type { VpcRow } from "@/lib/hooks/use-vpcs";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

type SortKey = "id" | "name" | "cidr" | "subnets";
type SortDir = "asc" | "desc";

export function VpcTable({
  vpcs,
  onDelete,
  onSnippet,
}: {
  vpcs: VpcRow[];
  onDelete: (v: VpcRow) => void;
  onSnippet?: (v: VpcRow) => void;
}) {
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<{ key: SortKey; dir: SortDir }>({
    key: "id",
    dir: "asc",
  });

  const filtered = useMemo(() => {
    if (!search) return vpcs;
    const q = search.toLowerCase();
    return vpcs.filter(
      (v) =>
        v.id.toLowerCase().includes(q) ||
        v.cidr.toLowerCase().includes(q) ||
        (v.name ?? "").toLowerCase().includes(q),
    );
  }, [vpcs, search]);

  const sorted = useMemo(() => {
    const copy = [...filtered];
    copy.sort((a, b) => {
      let av: string | number = "";
      let bv: string | number = "";
      if (sort.key === "id") {
        av = a.id;
        bv = b.id;
      } else if (sort.key === "name") {
        av = a.name ?? "";
        bv = b.name ?? "";
      } else if (sort.key === "cidr") {
        av = a.cidr;
        bv = b.cidr;
      } else {
        av = a.subnetCount;
        bv = b.subnetCount;
      }
      if (av < bv) return sort.dir === "asc" ? -1 : 1;
      if (av > bv) return sort.dir === "asc" ? 1 : -1;
      return 0;
    });
    // Default VPC floats to the top regardless of sort
    copy.sort((a, b) => Number(b.isDefault) - Number(a.isDefault));
    return copy;
  }, [filtered, sort]);

  const toggleSort = (key: SortKey) =>
    setSort((s) =>
      s.key === key
        ? { key, dir: s.dir === "asc" ? "desc" : "asc" }
        : { key, dir: "asc" },
    );

  const copyId = (id: string) => {
    void navigator.clipboard.writeText(id);
    toast.success("VPC ID copied", { description: id });
  };

  return (
    <div className="flex flex-col gap-3.5">
      <div className="flex items-center gap-2.5">
        <div className="flex h-8 min-w-[280px] items-center gap-1.5 rounded-[7px] border border-[color:var(--border)] bg-[color:var(--surface)] pl-2 pr-1.5">
          <Search className="size-3.5 text-[color:var(--text-muted)]" />
          <input
            type="text"
            placeholder="Filter by id, name, or CIDR…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="flex-1 border-0 bg-transparent text-[13px] text-[color:var(--text)] outline-none placeholder:text-[color:var(--text-faint)]"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              aria-label="Clear filter"
              className="text-[color:var(--text-faint)] hover:text-[color:var(--text)]"
            >
              <X className="size-3.5" />
            </button>
          )}
        </div>
        <div className="ml-auto text-[12px] text-[color:var(--text-muted)]">
          <span className="tabular-nums">{sorted.length}</span> of{" "}
          <span className="tabular-nums">{vpcs.length}</span>
        </div>
      </div>

      <div className="overflow-hidden rounded-[12px] border border-[color:var(--border-soft)] bg-[color:var(--surface)] shadow-[var(--shadow-1)]">
        <table className="w-full border-collapse">
          <thead>
            <tr>
              <Th onClick={() => toggleSort("id")} sort={sort} k="id">
                VPC ID
              </Th>
              <Th onClick={() => toggleSort("name")} sort={sort} k="name">
                Name
              </Th>
              <Th onClick={() => toggleSort("cidr")} sort={sort} k="cidr">
                CIDR
              </Th>
              <Th onClick={() => toggleSort("subnets")} sort={sort} k="subnets">
                Subnets
              </Th>
              <th className="border-b border-[color:var(--border-soft)] bg-[color:var(--surface-2)] px-[var(--row-pad-x)] py-2.5 text-left text-[11px] font-medium uppercase tracking-[0.04em] text-[color:var(--text-muted)]">
                State
              </th>
              <th className="border-b border-[color:var(--border-soft)] bg-[color:var(--surface-2)]" />
            </tr>
          </thead>
          <tbody>
            {sorted.map((v) => (
              <tr
                key={v.id}
                className="group/row border-b border-[color:var(--border-soft)] transition-colors last:border-b-0 hover:bg-[color:var(--surface-2)]"
                style={{ height: "var(--row-h)" }}
              >
                <td className="px-[var(--row-pad-x)]">
                  <div className="flex items-center gap-2.5">
                    <Network className="size-3.5 text-[color:var(--accent)]" />
                    <Link
                      href={`/vpc?vpc=${encodeURIComponent(v.id)}`}
                      className="font-mono text-[12.5px] font-medium text-[color:var(--text)] hover:text-[color:var(--accent-text)]"
                    >
                      {v.id}
                    </Link>
                    {v.isDefault && (
                      <span className="inline-flex items-center rounded-[4px] border border-[color:var(--accent-soft-border)] bg-[color:var(--accent-soft)] px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.04em] text-[color:var(--accent-text)]">
                        default
                      </span>
                    )}
                  </div>
                </td>
                <td className="px-[var(--row-pad-x)] text-[13px] text-[color:var(--text-1)]">
                  {v.name ?? <span className="text-[color:var(--text-faint)]">—</span>}
                </td>
                <td className="px-[var(--row-pad-x)] font-mono text-[12.5px] text-[color:var(--text-muted)]">
                  {v.cidr}
                </td>
                <td className="px-[var(--row-pad-x)] text-[13px] text-[color:var(--text-muted)] tabular-nums">
                  {v.subnetCount}
                </td>
                <td className="px-[var(--row-pad-x)]">
                  <StatePill state={v.state} />
                </td>
                <td className="px-2.5 text-right">
                  <span className="inline-flex translate-x-1 items-center gap-0.5 opacity-0 transition-all group-hover/row:translate-x-0 group-hover/row:opacity-100">
                    <Tooltip>
                      <TooltipTrigger
                        render={
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            aria-label="SDK snippet"
                            onClick={() => {
                              if (onSnippet) onSnippet(v);
                            }}
                          >
                            <Terminal className="size-3.5" />
                          </Button>
                        }
                      />
                      <TooltipContent side="top">SDK snippet</TooltipContent>
                    </Tooltip>
                    <Tooltip>
                      <TooltipTrigger
                        render={
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            aria-label="Copy VPC ID"
                            onClick={() => copyId(v.id)}
                          >
                            <Copy className="size-3.5" />
                          </Button>
                        }
                      />
                      <TooltipContent side="top">Copy ID</TooltipContent>
                    </Tooltip>
                    <DropdownMenu>
                      <DropdownMenuTrigger
                        render={
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            aria-label="More actions"
                          >
                            <MoreHorizontal className="size-3.5" />
                          </Button>
                        }
                      />
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => copyId(v.id)}>
                          <Copy className="size-3.5" />
                          Copy ID
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => onDelete(v)}
                          disabled={v.isDefault}
                          className="text-[color:var(--err)] focus:text-[color:var(--err)]"
                        >
                          <Trash2 className="size-3.5" />
                          {v.isDefault ? "Default VPC — protected" : "Delete VPC…"}
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </span>
                </td>
              </tr>
            ))}
            {sorted.length === 0 && (
              <tr>
                <td
                  colSpan={6}
                  className="px-[var(--row-pad-x)] py-10 text-center text-[13px] text-[color:var(--text-muted)]"
                >
                  No VPCs match <b className="text-[color:var(--text)]">{search}</b>.
                </td>
              </tr>
            )}
          </tbody>
        </table>
        <div className="flex items-center justify-between border-t border-[color:var(--border-soft)] bg-[color:var(--bg-sunken)] px-3.5 py-2.5 text-[12px] text-[color:var(--text-muted)]">
          <span>
            <span className="tabular-nums">{sorted.length}</span>{" "}
            {sorted.length === 1 ? "VPC" : "VPCs"}
          </span>
          <span className="flex items-center gap-1.5">
            <kbd className="fci-kbd">↑</kbd>
            <kbd className="fci-kbd">↓</kbd>
            <span className="ml-1">sort</span>
          </span>
        </div>
      </div>
    </div>
  );
}

function StatePill({ state }: { state: string }) {
  const ok = state === "available";
  const pending = state === "pending";
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-[4px] border px-1.5 py-0.5 text-[10.5px] font-semibold uppercase tracking-[0.04em]",
        ok
          ? "border-[color:var(--ok-soft-border)] bg-[color:var(--ok-soft)] text-[color:color-mix(in_oklab,var(--ok)_55%,var(--text))]"
          : pending
            ? "border-[color:color-mix(in_oklab,var(--warn)_25%,var(--border))] bg-[color:var(--warn-soft)] text-[color:color-mix(in_oklab,var(--warn)_55%,var(--text))]"
            : "border-[color:var(--border-soft)] bg-[color:var(--surface-3)] text-[color:var(--text-muted)]",
      )}
    >
      <span
        className={cn(
          "size-1.5 rounded-full",
          ok
            ? "bg-[color:var(--ok)]"
            : pending
              ? "bg-[color:var(--warn)]"
              : "bg-[color:var(--text-faint)]",
        )}
      />
      {state || "unknown"}
    </span>
  );
}

function Th({
  children,
  onClick,
  sort,
  k,
}: {
  children: React.ReactNode;
  onClick: () => void;
  sort: { key: SortKey; dir: SortDir };
  k: SortKey;
}) {
  const active = sort.key === k;
  return (
    <th
      className={cn(
        "select-none border-b border-[color:var(--border-soft)] bg-[color:var(--surface-2)] px-[var(--row-pad-x)] py-2.5 text-left text-[11px] font-medium uppercase tracking-[0.04em]",
        active ? "text-[color:var(--text-1)]" : "text-[color:var(--text-muted)]",
      )}
    >
      <button
        type="button"
        onClick={onClick}
        className="inline-flex items-center gap-1 hover:text-[color:var(--text)]"
      >
        {children}
        {active &&
          (sort.dir === "asc" ? (
            <ArrowUp className="size-2.5" strokeWidth={2.4} />
          ) : (
            <ArrowDown className="size-2.5" strokeWidth={2.4} />
          ))}
      </button>
    </th>
  );
}
