"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  Copy,
  MoreHorizontal,
  Search,
  Shield,
  Terminal,
  Trash2,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import type { SgRow } from "@/lib/hooks/use-security-groups";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

type SortKey = "id" | "name" | "vpc" | "inbound" | "outbound";
type SortDir = "asc" | "desc";

const ALL_VPCS = "__all__";

export function SgTable({
  groups,
  onDelete,
  onSnippet,
}: {
  groups: SgRow[];
  onDelete: (g: SgRow) => void;
  onSnippet?: (g: SgRow) => void;
}) {
  const [search, setSearch] = useState("");
  const [vpcFilter, setVpcFilter] = useState<string>(ALL_VPCS);
  const [sort, setSort] = useState<{ key: SortKey; dir: SortDir }>({
    key: "name",
    dir: "asc",
  });

  const vpcOptions = useMemo(() => {
    const ids = Array.from(new Set(groups.map((g) => g.vpcId).filter(Boolean)));
    ids.sort();
    return ids;
  }, [groups]);

  const filtered = useMemo(() => {
    let arr = groups;
    if (vpcFilter !== ALL_VPCS) arr = arr.filter((g) => g.vpcId === vpcFilter);
    if (search) {
      const q = search.toLowerCase();
      arr = arr.filter(
        (g) =>
          g.id.toLowerCase().includes(q) ||
          g.name.toLowerCase().includes(q) ||
          g.description.toLowerCase().includes(q),
      );
    }
    return arr;
  }, [groups, search, vpcFilter]);

  const sorted = useMemo(() => {
    const copy = [...filtered];
    copy.sort((a, b) => {
      let av: string | number = "";
      let bv: string | number = "";
      switch (sort.key) {
        case "id":
          av = a.id;
          bv = b.id;
          break;
        case "name":
          av = a.name;
          bv = b.name;
          break;
        case "vpc":
          av = a.vpcId;
          bv = b.vpcId;
          break;
        case "inbound":
          av = a.inboundCount;
          bv = b.inboundCount;
          break;
        case "outbound":
          av = a.outboundCount;
          bv = b.outboundCount;
          break;
      }
      if (av < bv) return sort.dir === "asc" ? -1 : 1;
      if (av > bv) return sort.dir === "asc" ? 1 : -1;
      return 0;
    });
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
    toast.success("Group ID copied", { description: id });
  };

  return (
    <div className="flex flex-col gap-3.5">
      <div className="flex items-center gap-2.5">
        <div className="flex h-8 min-w-[280px] items-center gap-1.5 rounded-[7px] border border-[color:var(--border)] bg-[color:var(--surface)] pl-2 pr-1.5">
          <Search className="size-3.5 text-[color:var(--text-muted)]" />
          <input
            type="text"
            placeholder="Filter by id, name, description…"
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
        {vpcOptions.length > 0 && (
          <DropdownMenu>
            <DropdownMenuTrigger className="inline-flex h-8 items-center gap-1.5 rounded-[7px] border border-[color:var(--border)] bg-[color:var(--surface)] px-2.5 text-[12.5px] text-[color:var(--text-1)] outline-none hover:bg-[color:var(--surface-2)]">
              <span className="text-[color:var(--text-muted)]">VPC:</span>
              <span className="font-mono">
                {vpcFilter === ALL_VPCS ? "all" : vpcFilter}
              </span>
              <ChevronDown className="size-3 text-[color:var(--text-muted)]" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start">
              <DropdownMenuRadioGroup
                value={vpcFilter}
                onValueChange={setVpcFilter}
              >
                <DropdownMenuRadioItem value={ALL_VPCS}>All VPCs</DropdownMenuRadioItem>
                {vpcOptions.map((id) => (
                  <DropdownMenuRadioItem key={id} value={id}>
                    <span className="font-mono">{id}</span>
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
        <div className="ml-auto text-[12px] text-[color:var(--text-muted)]">
          <span className="tabular-nums">{sorted.length}</span> of{" "}
          <span className="tabular-nums">{groups.length}</span>
        </div>
      </div>

      <div className="overflow-hidden rounded-[12px] border border-[color:var(--border-soft)] bg-[color:var(--surface)] shadow-[var(--shadow-1)]">
        <table className="w-full border-collapse">
          <thead>
            <tr>
              <Th onClick={() => toggleSort("id")} sort={sort} k="id">
                Group ID
              </Th>
              <Th onClick={() => toggleSort("name")} sort={sort} k="name">
                Name
              </Th>
              <Th onClick={() => toggleSort("vpc")} sort={sort} k="vpc">
                VPC
              </Th>
              <Th onClick={() => toggleSort("inbound")} sort={sort} k="inbound">
                Inbound
              </Th>
              <Th onClick={() => toggleSort("outbound")} sort={sort} k="outbound">
                Outbound
              </Th>
              <th className="border-b border-[color:var(--border-soft)] bg-[color:var(--surface-2)] px-[var(--row-pad-x)] py-2.5 text-left text-[11px] font-medium uppercase tracking-[0.04em] text-[color:var(--text-muted)]">
                Description
              </th>
              <th className="border-b border-[color:var(--border-soft)] bg-[color:var(--surface-2)]" />
            </tr>
          </thead>
          <tbody>
            {sorted.map((g) => (
              <tr
                key={g.id}
                className="group/row border-b border-[color:var(--border-soft)] transition-colors last:border-b-0 hover:bg-[color:var(--surface-2)]"
                style={{ height: "var(--row-h)" }}
              >
                <td className="px-[var(--row-pad-x)]">
                  <div className="flex items-center gap-2.5">
                    <Shield className="size-3.5 text-[color:var(--accent)]" />
                    <Link
                      href={`/security-groups?sg=${encodeURIComponent(g.id)}`}
                      className="font-mono text-[12.5px] font-medium text-[color:var(--text)] hover:text-[color:var(--accent-text)]"
                    >
                      {g.id}
                    </Link>
                  </div>
                </td>
                <td className="px-[var(--row-pad-x)] text-[13px] text-[color:var(--text-1)]">
                  {g.name || <span className="text-[color:var(--text-faint)]">—</span>}
                </td>
                <td className="px-[var(--row-pad-x)] font-mono text-[12.5px] text-[color:var(--text-muted)]">
                  <Link
                    href={`/vpc?vpc=${encodeURIComponent(g.vpcId)}`}
                    className="hover:text-[color:var(--accent-text)]"
                  >
                    {g.vpcId}
                  </Link>
                </td>
                <td className="px-[var(--row-pad-x)] text-[13px] tabular-nums text-[color:var(--text-1)]">
                  {g.inboundCount}
                </td>
                <td className="px-[var(--row-pad-x)] text-[13px] tabular-nums text-[color:var(--text-1)]">
                  {g.outboundCount}
                </td>
                <td className="px-[var(--row-pad-x)] text-[12.5px] text-[color:var(--text-muted)]">
                  <span className="line-clamp-1 max-w-[28ch]">{g.description}</span>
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
                              if (onSnippet) onSnippet(g);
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
                            aria-label="Copy group ID"
                            onClick={() => copyId(g.id)}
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
                        <DropdownMenuItem onClick={() => copyId(g.id)}>
                          <Copy className="size-3.5" />
                          Copy ID
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => onDelete(g)}
                          disabled={g.name === "default"}
                          className="text-[color:var(--err)] focus:text-[color:var(--err)]"
                        >
                          <Trash2 className="size-3.5" />
                          {g.name === "default" ? "Default — protected" : "Delete group…"}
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
                  colSpan={7}
                  className="px-[var(--row-pad-x)] py-10 text-center text-[13px] text-[color:var(--text-muted)]"
                >
                  No security groups match{" "}
                  <b className="text-[color:var(--text)]">{search || vpcFilter}</b>.
                </td>
              </tr>
            )}
          </tbody>
        </table>
        <div className="flex items-center justify-between border-t border-[color:var(--border-soft)] bg-[color:var(--bg-sunken)] px-3.5 py-2.5 text-[12px] text-[color:var(--text-muted)]">
          <span>
            <span className="tabular-nums">{sorted.length}</span>{" "}
            {sorted.length === 1 ? "group" : "groups"}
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
