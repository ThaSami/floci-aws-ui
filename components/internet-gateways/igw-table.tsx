"use client";

import { useState } from "react";
import Link from "next/link";
import { Cable, MoreHorizontal, Search, Terminal, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { IgwRow } from "@/lib/hooks/use-internet-gateways";
import { cn } from "@/lib/utils";

type SortKey = "id" | "name" | "vpc" | "state";
type SortDir = "asc" | "desc";

export function IgwTable({
  igws,
  onDelete,
  onAttach,
  onDetach,
  onSnippet,
}: {
  igws: IgwRow[];
  onDelete: (igw: IgwRow) => void;
  onAttach: (igw: IgwRow) => void;
  onDetach: (igw: IgwRow) => void;
  onSnippet?: (igw: IgwRow) => void;
}) {
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<{ key: SortKey; dir: SortDir }>({
    key: "id",
    dir: "asc",
  });

  const filtered = igws.filter((igw) => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      igw.id.toLowerCase().includes(q) ||
      (igw.name?.toLowerCase().includes(q) ?? false) ||
      (igw.attachedVpcId?.toLowerCase().includes(q) ?? false) ||
      igw.state.toLowerCase().includes(q)
    );
  });

  const sorted = [...filtered].sort((a, b) => {
    const dir = sort.dir === "asc" ? 1 : -1;
    const av = sortVal(a, sort.key);
    const bv = sortVal(b, sort.key);
    return av < bv ? -dir : av > bv ? dir : 0;
  });

  const toggleSort = (key: SortKey) => {
    setSort((s) =>
      s.key === key ? { key, dir: s.dir === "asc" ? "desc" : "asc" } : { key, dir: "asc" },
    );
  };

  return (
    <div className="overflow-hidden rounded-[12px] border border-[color:var(--border-soft)] bg-[color:var(--surface)] shadow-[var(--shadow-1)]">
      <div className="flex items-center gap-2 border-b border-[color:var(--border-soft)] px-[var(--row-pad-x)] py-2">
        <Search className="size-3.5 text-[color:var(--text-muted)]" aria-hidden />
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Filter internet gateways…"
          className="h-7 border-none bg-transparent text-[13px] shadow-none placeholder:text-[color:var(--text-faint)] focus-visible:ring-0"
        />
      </div>
      <table className="w-full border-collapse text-[13px]">
        <thead>
          <tr>
            <SortTh onClick={() => toggleSort("id")} sort={sort} k="id">
              ID
            </SortTh>
            <SortTh onClick={() => toggleSort("name")} sort={sort} k="name">
              Name
            </SortTh>
            <SortTh onClick={() => toggleSort("vpc")} sort={sort} k="vpc">
              Attached VPC
            </SortTh>
            <SortTh onClick={() => toggleSort("state")} sort={sort} k="state">
              State
            </SortTh>
            <th className="border-b border-[color:var(--border-soft)] bg-[color:var(--surface-2)]" />
          </tr>
        </thead>
        <tbody>
          {sorted.map((igw) => (
            <tr
              key={igw.id}
              className="group/row border-b border-[color:var(--border-soft)] last:border-b-0 hover:bg-[color:var(--surface-2)]"
              style={{ height: "var(--row-h)" }}
            >
              <td className="px-[var(--row-pad-x)]">
                <div className="flex items-center gap-2.5">
                  <Cable className="size-3.5 text-[color:var(--accent)]" />
                  <Link
                    href={`/internet-gateways?igw=${encodeURIComponent(igw.id)}`}
                    className="font-mono text-[12.5px] text-[color:var(--accent-text)] hover:underline"
                  >
                    {igw.id}
                  </Link>
                  {igw.isDefault && (
                    <span className="inline-flex items-center rounded-[4px] border border-[color:var(--accent-soft-border)] bg-[color:var(--accent-soft)] px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.04em] text-[color:var(--accent-text)]">
                      default
                    </span>
                  )}
                </div>
              </td>
              <td className="px-[var(--row-pad-x)] text-[13px] text-[color:var(--text-1)]">
                {igw.name ?? <span className="text-[color:var(--text-faint)]">—</span>}
              </td>
              <td className="px-[var(--row-pad-x)] text-[13px]">
                {igw.attachedVpcId ? (
                  <Link
                    href={`/vpc?vpc=${encodeURIComponent(igw.attachedVpcId)}`}
                    className="font-mono text-[12.5px] text-[color:var(--text-muted)] hover:text-[color:var(--accent-text)] hover:underline"
                  >
                    {igw.attachedVpcId}
                  </Link>
                ) : (
                  <span className="text-[color:var(--text-faint)]">Detached</span>
                )}
              </td>
              <td className="px-[var(--row-pad-x)]">
                <StatePill state={igw.state} />
              </td>
              <td className="px-2.5 text-right">
                <span className="inline-flex translate-x-1 items-center gap-0.5 opacity-0 transition-all group-hover/row:translate-x-0 group-hover/row:opacity-100">
                  <DropdownMenu>
                    <DropdownMenuTrigger
                      render={
                        <Button variant="ghost" size="icon-sm" aria-label="Actions">
                          <MoreHorizontal className="size-3.5" />
                        </Button>
                      }
                    />
                    <DropdownMenuContent align="end">
                      {onSnippet && (
                        <DropdownMenuItem onClick={() => onSnippet(igw)}>
                          <Terminal className="size-3.5" />
                          SDK snippet
                        </DropdownMenuItem>
                      )}
                      {!igw.attachedVpcId && (
                        <DropdownMenuItem onClick={() => onAttach(igw)}>
                          <Cable className="size-3.5" />
                          Attach to VPC
                        </DropdownMenuItem>
                      )}
                      {igw.attachedVpcId && (
                        <DropdownMenuItem onClick={() => onDetach(igw)}>
                          <Cable className="size-3.5" />
                          Detach from VPC
                        </DropdownMenuItem>
                      )}
                      <DropdownMenuItem
                        onClick={() => onDelete(igw)}
                        className="text-[color:var(--err)] focus:text-[color:var(--err)]"
                        disabled={!!igw.attachedVpcId}
                      >
                        <Trash2 className="size-3.5" />
                        {igw.attachedVpcId ? "Detach first to delete" : "Delete"}
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function sortVal(igw: IgwRow, key: SortKey): string {
  switch (key) {
    case "id":
      return igw.id;
    case "name":
      return igw.name ?? "\uffff";
    case "vpc":
      return igw.attachedVpcId ?? "\uffff";
    case "state":
      return igw.state;
  }
}

function SortTh({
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
      className="cursor-pointer select-none border-b border-[color:var(--border-soft)] bg-[color:var(--surface-2)] px-[var(--row-pad-x)] py-2.5 text-left text-[11px] font-medium uppercase tracking-[0.04em] text-[color:var(--text-muted)]"
      onClick={onClick}
      aria-sort={active ? (sort.dir === "asc" ? "ascending" : "descending") : undefined}
    >
      <span className="inline-flex items-center gap-1">
        {children}
        {active && (
          <span className="text-[9px] text-[color:var(--text-faint)]">
            {sort.dir === "asc" ? "▲" : "▼"}
          </span>
        )}
      </span>
    </th>
  );
}

function StatePill({ state }: { state: string }) {
  const attached = state === "available" || state === "attached";
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-[4px] border px-1.5 py-0.5 text-[10.5px] font-semibold uppercase tracking-[0.04em]",
        attached
          ? "border-[color:var(--ok-soft-border)] bg-[color:var(--ok-soft)] text-[color:color-mix(in_oklab,var(--ok)_55%,var(--text))]"
          : "border-[color:var(--border-soft)] bg-[color:var(--surface-3)] text-[color:var(--text-muted)]",
      )}
    >
      <span
        className={cn(
          "size-1.5 rounded-full",
          attached ? "bg-[color:var(--ok)]" : "bg-[color:var(--text-faint)]",
        )}
      />
      {attached ? "Attached" : "Detached"}
    </span>
  );
}
