"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowDown,
  ArrowRight,
  ArrowUp,
  MessageSquare,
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
import type { QueueRow } from "@/lib/hooks/use-queues";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

type SortKey = "name" | "type" | "depth" | "inFlight" | "created";
type SortDir = "asc" | "desc";

function fmtDate(d?: Date): string {
  if (!d) return "—";
  return d.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function QueueTable({
  queues,
  filterType,
  onPurge,
  onDelete,
  onSnippet,
}: {
  queues: QueueRow[];
  filterType: "All" | "Standard" | "FIFO";
  onPurge: (queue: QueueRow) => void;
  onDelete: (queue: QueueRow) => void;
  onSnippet?: (queue: QueueRow) => void;
}) {
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<{ key: SortKey; dir: SortDir }>({
    key: "created",
    dir: "desc",
  });

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return queues.filter(
      (qr) =>
        (filterType === "All" || qr.type === filterType) &&
        (!search || qr.name.toLowerCase().includes(q)),
    );
  }, [queues, search, filterType]);

  const sorted = useMemo(() => {
    const copy = [...filtered];
    copy.sort((a, b) => {
      let av: string | number = "";
      let bv: string | number = "";
      if (sort.key === "name") {
        av = a.name;
        bv = b.name;
      } else if (sort.key === "type") {
        av = a.type;
        bv = b.type;
      } else if (sort.key === "depth") {
        av = a.depth;
        bv = b.depth;
      } else if (sort.key === "inFlight") {
        av = a.inFlight;
        bv = b.inFlight;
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

  const copyUrl = (q: QueueRow) => {
    void navigator.clipboard.writeText(q.displayUrl);
    toast.success("URL copied", { description: q.displayUrl });
  };

  const totalPending = sorted.reduce((a, q) => a + q.depth, 0);
  const totalInFlight = sorted.reduce((a, q) => a + q.inFlight, 0);

  return (
    <div className="flex flex-col gap-3.5">
      <div className="flex items-center gap-2.5">
        <div className="flex h-8 min-w-[280px] items-center gap-1.5 rounded-[7px] border border-[color:var(--border)] bg-[color:var(--surface)] pl-2 pr-1.5">
          <Search className="size-3.5 text-[color:var(--text-muted)]" />
          <input
            type="text"
            placeholder="Filter queues by name…"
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
          <span className="tabular-nums">{queues.length}</span>
        </div>
      </div>

      <div className="overflow-hidden rounded-[12px] border border-[color:var(--border-soft)] bg-[color:var(--surface)] shadow-[var(--shadow-1)]">
        <table className="w-full border-collapse">
          <thead>
            <tr>
              <Th onClick={() => toggleSort("name")} sort={sort} k="name">Name</Th>
              <Th onClick={() => toggleSort("type")} sort={sort} k="type">Type</Th>
              <Th onClick={() => toggleSort("depth")} sort={sort} k="depth" right>
                Approx. depth
              </Th>
              <Th onClick={() => toggleSort("inFlight")} sort={sort} k="inFlight" right>
                In flight
              </Th>
              <th className="border-b border-[color:var(--border-soft)] bg-[color:var(--surface-2)] px-[var(--row-pad-x)] py-2.5 text-left text-[11px] font-medium uppercase tracking-[0.04em] text-[color:var(--text-muted)]">
                DLQ
              </th>
              <Th onClick={() => toggleSort("created")} sort={sort} k="created" right>
                Created
              </Th>
              <th className="border-b border-[color:var(--border-soft)] bg-[color:var(--surface-2)]" />
            </tr>
          </thead>
          <tbody>
            {sorted.map((q) => (
              <QueueRowEl
                key={q.name}
                q={q}
                onPurge={() => onPurge(q)}
                onDelete={() => onDelete(q)}
                onCopyUrl={() => copyUrl(q)}
                onSnippet={onSnippet ? () => onSnippet(q) : undefined}
              />
            ))}
            {sorted.length === 0 && (
              <tr>
                <td
                  colSpan={7}
                  className="px-[var(--row-pad-x)] py-10 text-center text-[13px] text-[color:var(--text-muted)]"
                >
                  No queues match the current filters.
                </td>
              </tr>
            )}
          </tbody>
        </table>
        <div className="flex items-center justify-between border-t border-[color:var(--border-soft)] bg-[color:var(--bg-sunken)] px-3.5 py-2.5 text-[12px] text-[color:var(--text-muted)]">
          <span>
            <span className="tabular-nums">{sorted.length}</span>{" "}
            {sorted.length === 1 ? "queue" : "queues"} ·{" "}
            <span className="tabular-nums">{totalPending.toLocaleString()}</span> pending ·{" "}
            <span className="tabular-nums">{totalInFlight.toLocaleString()}</span> in flight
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

function QueueRowEl({
  q,
  onPurge,
  onDelete,
  onCopyUrl,
  onSnippet,
}: {
  q: QueueRow;
  onPurge: () => void;
  onDelete: () => void;
  onCopyUrl: () => void;
  onSnippet?: () => void;
}) {
  const detailHref = `/sqs?queue=${encodeURIComponent(q.name)}`;
  return (
    <tr
      className="group/row border-b border-[color:var(--border-soft)] transition-colors last:border-b-0 hover:bg-[color:var(--surface-2)]"
      style={{ height: "var(--row-h)" }}
    >
      <td className="px-[var(--row-pad-x)]">
        <div className="flex items-center gap-2.5 text-[13px]">
          <MessageSquare className="size-3.5 text-[color:var(--accent)]" />
          <Link
            href={detailHref}
            className="font-medium text-[color:var(--text)] hover:text-[color:var(--accent-text)]"
          >
            {q.name}
          </Link>
          {q.isDlq && (
            <span className="inline-flex items-center gap-1 rounded-[4px] border border-[color:color-mix(in_oklab,var(--warn)_30%,var(--border))] bg-[color:var(--warn-soft)] px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.04em] text-[color:color-mix(in_oklab,var(--warn)_55%,var(--text))]">
              <AlertTriangle className="size-2.5" strokeWidth={2.4} />
              DLQ
            </span>
          )}
        </div>
      </td>
      <td className="px-[var(--row-pad-x)]">
        <span className="fci-qtype" data-t={q.type}>
          {q.type}
        </span>
      </td>
      <td className="px-[var(--row-pad-x)] text-right text-[13px]">
        <DepthCell depth={q.depth} />
      </td>
      <td className="px-[var(--row-pad-x)] text-right text-[13px] tabular-nums">
        {q.inFlight > 0 ? (
          <b className="font-semibold text-[color:var(--text)]">
            {q.inFlight.toLocaleString()}
          </b>
        ) : (
          <span className="text-[color:var(--text-muted)]">0</span>
        )}
      </td>
      <td className="px-[var(--row-pad-x)] text-[13px]">
        {q.dlqName ? (
          <Link
            href={`/sqs?queue=${encodeURIComponent(q.dlqName)}`}
            className="inline-flex items-center gap-1.5 rounded-[4px] px-1.5 py-0.5 text-[color:var(--text-muted)] hover:bg-[color:var(--surface-3)] hover:text-[color:var(--text-1)]"
          >
            <ArrowRight className="size-3" strokeWidth={2} />
            {q.dlqName}
          </Link>
        ) : (
          <span className="text-[color:var(--text-faint)]">—</span>
        )}
      </td>
      <td className="px-[var(--row-pad-x)] text-right text-[13px] tabular-nums text-[color:var(--text-muted)]">
        {fmtDate(q.createdAt)}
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
                    if (onSnippet) onSnippet();
                    else toast.info("SDK snippet dialog");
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
                  aria-label="Purge queue"
                  onClick={onPurge}
                >
                  <Trash2 className="size-3.5" />
                </Button>
              }
            />
            <TooltipContent side="top">Purge queue</TooltipContent>
          </Tooltip>
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button variant="ghost" size="icon-sm" aria-label="More actions">
                  <MoreHorizontal className="size-3.5" />
                </Button>
              }
            />
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={onCopyUrl}>Copy URL</DropdownMenuItem>
              <DropdownMenuItem onClick={onPurge}>Purge queue…</DropdownMenuItem>
              <DropdownMenuItem
                className="text-[color:var(--err)] focus:text-[color:var(--err)]"
                onClick={onDelete}
              >
                <Trash2 className="size-3.5" />
                Delete queue…
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </span>
      </td>
    </tr>
  );
}

/**
 * Shows the depth number with a 1.8 s mint flash when it changes. The
 * key={depth} re-mounts the span on each tick so the CSS animation replays.
 * A ref tracks the previous value so the direction arrow is correct without
 * lifting state into the parent.
 */
function DepthCell({ depth }: { depth: number }) {
  const prevRef = useRef(depth);
  // eslint-disable-next-line react-hooks/refs -- legit: tracking previous prop value for cosmetic direction arrow
  const prev = prevRef.current;
  useEffect(() => {
    prevRef.current = depth;
  }, [depth]);

  const dir: "up" | "down" | "flat" =
    depth > prev ? "up" : depth < prev ? "down" : "flat";

  return (
    <span className="inline-flex items-baseline gap-1.5 tabular-nums font-semibold text-[color:var(--text)]">
      <span key={depth} className="fci-tick-flash">
        {depth.toLocaleString()}
      </span>
      {dir === "up" && (
        <span className="text-[10.5px] font-normal text-[color:var(--warn)]" aria-hidden>
          ▲
        </span>
      )}
      {dir === "down" && (
        <span className="text-[10.5px] font-normal text-[color:var(--ok)]" aria-hidden>
          ▼
        </span>
      )}
    </span>
  );
}

function Th({
  children,
  onClick,
  sort,
  k,
  right,
}: {
  children: React.ReactNode;
  onClick: () => void;
  sort: { key: SortKey; dir: SortDir };
  k: SortKey;
  right?: boolean;
}) {
  const active = sort.key === k;
  return (
    <th
      className={cn(
        "select-none border-b border-[color:var(--border-soft)] bg-[color:var(--surface-2)] px-[var(--row-pad-x)] py-2.5 text-[11px] font-medium uppercase tracking-[0.04em]",
        right ? "text-right" : "text-left",
        active ? "text-[color:var(--text-1)]" : "text-[color:var(--text-muted)]",
      )}
    >
      <button
        type="button"
        onClick={onClick}
        className={cn(
          "inline-flex items-center gap-1 hover:text-[color:var(--text)]",
          right && "flex-row-reverse",
        )}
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
