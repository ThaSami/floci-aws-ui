"use client";

import { useState } from "react";
import Link from "next/link";
import { MoreHorizontal, Search, Terminal, Trash2, Waypoints } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { RtRow } from "@/lib/hooks/use-route-tables";
import { cn } from "@/lib/utils";

type SortKey = "id" | "name" | "vpc" | "routes" | "associations";
type SortDir = "asc" | "desc";

export function RtTable({
  rts,
  onDelete,
  onSnippet,
}: {
  rts: RtRow[];
  onDelete: (rt: RtRow) => void;
  onSnippet?: (rt: RtRow) => void;
}) {
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<{ key: SortKey; dir: SortDir }>({
    key: "id",
    dir: "asc",
  });

  const filtered = rts.filter((rt) => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      rt.id.toLowerCase().includes(q) ||
      (rt.name?.toLowerCase().includes(q) ?? false) ||
      rt.vpcId.toLowerCase().includes(q)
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
          placeholder="Filter route tables…"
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
              VPC
            </SortTh>
            <SortTh onClick={() => toggleSort("routes")} sort={sort} k="routes">
              Routes
            </SortTh>
            <SortTh onClick={() => toggleSort("associations")} sort={sort} k="associations">
              Associations
            </SortTh>
            <th className="border-b border-[color:var(--border-soft)] bg-[color:var(--surface-2)]" />
          </tr>
        </thead>
        <tbody>
          {sorted.map((rt) => (
            <tr
              key={rt.id}
              className="group/row border-b border-[color:var(--border-soft)] last:border-b-0 hover:bg-[color:var(--surface-2)]"
              style={{ height: "var(--row-h)" }}
            >
              <td className="px-[var(--row-pad-x)]">
                <div className="flex items-center gap-2.5">
                  <Waypoints className="size-3.5 text-[color:var(--accent)]" />
                  <Link
                    href={`/route-tables?rt=${encodeURIComponent(rt.id)}`}
                    className="font-mono text-[12.5px] text-[color:var(--accent-text)] hover:underline"
                  >
                    {rt.id}
                  </Link>
                  {rt.isMain && (
                    <span className="inline-flex items-center rounded-[4px] border border-[color:var(--accent-soft-border)] bg-[color:var(--accent-soft)] px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.04em] text-[color:var(--accent-text)]">
                      Main
                    </span>
                  )}
                </div>
              </td>
              <td className="px-[var(--row-pad-x)] text-[13px] text-[color:var(--text-1)]">
                {rt.name ?? <span className="text-[color:var(--text-faint)]">—</span>}
              </td>
              <td className="px-[var(--row-pad-x)] text-[13px]">
                <Link
                  href={`/vpc?vpc=${encodeURIComponent(rt.vpcId)}`}
                  className="font-mono text-[12.5px] text-[color:var(--text-muted)] hover:text-[color:var(--accent-text)] hover:underline"
                >
                  {rt.vpcId}
                </Link>
              </td>
              <td className="px-[var(--row-pad-x)] text-[13px] text-[color:var(--text-muted)] tabular-nums">
                {rt.routeCount}
              </td>
              <td className="px-[var(--row-pad-x)] text-[13px] text-[color:var(--text-muted)] tabular-nums">
                {rt.associationCount}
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
                        <DropdownMenuItem onClick={() => onSnippet(rt)}>
                          <Terminal className="size-3.5" />
                          SDK snippet
                        </DropdownMenuItem>
                      )}
                      <DropdownMenuItem
                        onClick={() => onDelete(rt)}
                        className="text-[color:var(--err)] focus:text-[color:var(--err)]"
                        disabled={rt.isMain}
                      >
                        <Trash2 className="size-3.5" />
                        {rt.isMain ? "Main — protected" : "Delete"}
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

function sortVal(rt: RtRow, key: SortKey): string | number {
  switch (key) {
    case "id":
      return rt.id;
    case "name":
      return rt.name ?? "\uffff";
    case "vpc":
      return rt.vpcId;
    case "routes":
      return rt.routeCount;
    case "associations":
      return rt.associationCount;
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
