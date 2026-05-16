"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Copy,
  HardDrive,
  Link2,
  MoreHorizontal,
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
import { useEndpoint } from "@/components/endpoint-provider";
import type { BucketRow } from "@/lib/hooks/use-buckets";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

type SortKey = "name" | "region" | "created";
type SortDir = "asc" | "desc";

function fmtDate(d?: Date): string {
  if (!d) return "—";
  return d.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function BucketTable({
  buckets,
  onDelete,
}: {
  buckets: BucketRow[];
  onDelete: (name: string) => void;
}) {
  const { displayEndpoint } = useEndpoint();
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<{ key: SortKey; dir: SortDir }>({
    key: "created",
    dir: "desc",
  });

  const filtered = useMemo(() => {
    if (!search) return buckets;
    const q = search.toLowerCase();
    return buckets.filter((b) => b.name.toLowerCase().includes(q));
  }, [buckets, search]);

  const sorted = useMemo(() => {
    const copy = [...filtered];
    copy.sort((a, b) => {
      let av: string | number = "";
      let bv: string | number = "";
      if (sort.key === "name") {
        av = a.name;
        bv = b.name;
      } else if (sort.key === "region") {
        av = a.region;
        bv = b.region;
      } else {
        av = a.createdAt?.getTime() ?? 0;
        bv = b.createdAt?.getTime() ?? 0;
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

  const copyUrl = (name: string) => {
    const url = `${displayEndpoint}/${name}`;
    void navigator.clipboard.writeText(url);
    toast.success("URL copied", { description: url });
  };

  return (
    <div className="flex flex-col gap-3.5">
      {/* Toolbar */}
      <div className="flex items-center gap-2.5">
        <div className="flex h-8 min-w-[280px] items-center gap-1.5 rounded-[7px] border border-[color:var(--border)] bg-[color:var(--surface)] pl-2 pr-1.5">
          <Search className="size-3.5 text-[color:var(--text-muted)]" />
          <input
            type="text"
            placeholder="Filter buckets by name…"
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
          <span className="tabular-nums">{buckets.length}</span>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-[12px] border border-[color:var(--border-soft)] bg-[color:var(--surface)] shadow-[var(--shadow-1)]">
        <table className="w-full border-collapse">
          <thead>
            <tr>
              <Th onClick={() => toggleSort("name")} sort={sort} k="name">
                Name
              </Th>
              <Th onClick={() => toggleSort("region")} sort={sort} k="region">
                Region
              </Th>
              <Th onClick={() => toggleSort("created")} sort={sort} k="created">
                Created
              </Th>
              <th className="border-b border-[color:var(--border-soft)] bg-[color:var(--surface-2)]" />
            </tr>
          </thead>
          <tbody>
            {sorted.map((b) => (
              <tr
                key={b.name}
                className="group/row border-b border-[color:var(--border-soft)] transition-colors last:border-b-0 hover:bg-[color:var(--surface-2)]"
                style={{ height: "var(--row-h)" }}
              >
                <td className="px-[var(--row-pad-x)]">
                  <div className="flex items-center gap-2.5 text-[13px] font-medium">
                    <HardDrive className="size-3.5 text-[color:var(--accent)]" />
                    <Link
                      href={`/s3?bucket=${encodeURIComponent(b.name)}`}
                      className="text-[color:var(--text)] hover:text-[color:var(--accent-text)]"
                    >
                      {b.name}
                    </Link>
                  </div>
                </td>
                <td className="px-[var(--row-pad-x)]">
                  <span className="font-mono text-[12.5px] text-[color:var(--text-muted)]">
                    {b.region}
                  </span>
                </td>
                <td className="px-[var(--row-pad-x)] text-[13px] text-[color:var(--text-muted)] tabular-nums">
                  {fmtDate(b.createdAt)}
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
                            onClick={() =>
                              toast.info("SDK snippet dialog", {
                                description: "Lands in Phase 5 with full multi-language tabs.",
                              })
                            }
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
                            aria-label="Copy bucket URL"
                            onClick={() => copyUrl(b.name)}
                          >
                            <Link2 className="size-3.5" />
                          </Button>
                        }
                      />
                      <TooltipContent side="top">Copy URL</TooltipContent>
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
                        <DropdownMenuItem
                          onClick={() => copyUrl(b.name)}
                        >
                          <Copy className="size-3.5" />
                          Copy URL
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => onDelete(b.name)}
                          className="text-[color:var(--err)] focus:text-[color:var(--err)]"
                        >
                          <Trash2 className="size-3.5" />
                          Delete bucket…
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
                  colSpan={4}
                  className="px-[var(--row-pad-x)] py-10 text-center text-[13px] text-[color:var(--text-muted)]"
                >
                  No buckets match <b className="text-[color:var(--text)]">{search}</b>.
                </td>
              </tr>
            )}
          </tbody>
        </table>
        <div className="flex items-center justify-between border-t border-[color:var(--border-soft)] bg-[color:var(--bg-sunken)] px-3.5 py-2.5 text-[12px] text-[color:var(--text-muted)]">
          <span>
            <span className="tabular-nums">{sorted.length}</span>{" "}
            {sorted.length === 1 ? "bucket" : "buckets"}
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
