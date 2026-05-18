"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  MoreHorizontal,
  Pause,
  Play,
  Power,
  RotateCw,
  Search,
  Server,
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
import type { InstanceRow } from "@/lib/hooks/use-instances";
import { stateToStatusToken } from "@/lib/ec2/catalog";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

type SortKey = "name" | "id" | "type" | "ami" | "state" | "launchTime" | "publicIp";
type SortDir = "asc" | "desc";

function fmtDate(d?: Date): string {
  if (!d) return "—";
  return d.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function relTime(d?: Date): string {
  if (!d) return "—";
  const diff = Date.now() - d.getTime();
  if (diff < 60_000) return "just now";
  if (diff < 60 * 60_000) return `${Math.round(diff / 60_000)}m ago`;
  if (diff < 24 * 60 * 60_000) return `${Math.round(diff / (60 * 60_000))}h ago`;
  return `${Math.round(diff / (24 * 60 * 60_000))}d ago`;
}

function StateDot({ state }: { state: string }) {
  const token = stateToStatusToken(state);
  return (
    <span className="inline-flex items-center gap-1.5">
      <span
        className={cn(
          "inline-block size-1.5 rounded-full",
          token === "ok" && "bg-[color:var(--ok)]",
          token === "warn" && "bg-[color:var(--warn)]",
          token === "err" && "bg-[color:var(--err)]",
          token === "faint" && "bg-[color:var(--text-faint)]",
        )}
      />
      <span className="text-[13px] text-[color:var(--text-1)]">
        {state.charAt(0).toUpperCase() + state.slice(1)}
      </span>
    </span>
  );
}

export function InstanceTable({
  instances,
  filterState,
  onTerminate,
  onSnippet,
}: {
  instances: InstanceRow[];
  filterState: "All" | "running" | "stopped" | "pending" | "terminated";
  onTerminate: (instance: InstanceRow) => void;
  onSnippet?: (instance: InstanceRow) => void;
}) {
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<{ key: SortKey; dir: SortDir }>({
    key: "launchTime",
    dir: "desc",
  });
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return instances.filter(
      (inst) =>
        (filterState === "All" || inst.state === filterState) &&
        (!search ||
          inst.name.toLowerCase().includes(q) ||
          inst.id.toLowerCase().includes(q) ||
          inst.type.toLowerCase().includes(q) ||
          inst.ami.toLowerCase().includes(q) ||
          inst.tags.some((t) => t.Key?.toLowerCase().includes(q) || t.Value?.toLowerCase().includes(q))),
    );
  }, [instances, search, filterState]);

  const sorted = useMemo(() => {
    const copy = [...filtered];
    copy.sort((a, b) => {
      let av: string | number = "";
      let bv: string | number = "";
      if (sort.key === "name") { av = a.name; bv = b.name; }
      else if (sort.key === "id") { av = a.id; bv = b.id; }
      else if (sort.key === "type") { av = a.type; bv = b.type; }
      else if (sort.key === "ami") { av = a.ami; bv = b.ami; }
      else if (sort.key === "state") { av = a.state; bv = b.state; }
      else if (sort.key === "launchTime") { av = a.launchTime?.getTime() ?? 0; bv = b.launchTime?.getTime() ?? 0; }
      else if (sort.key === "publicIp") { av = a.publicIp ?? ""; bv = b.publicIp ?? ""; }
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

  const toggleSelect = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const selectAll = () => {
    if (selected.size === sorted.length) {
      setSelected(new Set());
    } else {
      setSelected(new Set(sorted.map((i) => i.id)));
    }
  };

  const selectedRows = useMemo(
    () => instances.filter((i) => selected.has(i.id)),
    [instances, selected],
  );

  return (
    <div className="flex flex-col gap-3.5">
      <div className="flex items-center gap-2.5">
        <div className="flex h-8 min-w-[280px] items-center gap-1.5 rounded-[7px] border border-[color:var(--border)] bg-[color:var(--surface)] pl-2 pr-1.5">
          <Search className="size-3.5 text-[color:var(--text-muted)]" />
          <input
            type="text"
            placeholder="Filter instances by name, ID, type, AMI, or tags…"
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
        {selectedRows.length > 0 && (
          <BulkActionsBar
            selected={selectedRows}
            onDone={() => setSelected(new Set())}
          />
        )}
        <div className="ml-auto text-[12px] text-[color:var(--text-muted)]">
          <span className="tabular-nums">{sorted.length}</span> of{" "}
          <span className="tabular-nums">{instances.length}</span>
        </div>
      </div>

      <div className="overflow-hidden rounded-[12px] border border-[color:var(--border-soft)] bg-[color:var(--surface)] shadow-[var(--shadow-1)]">
        <table className="w-full border-collapse">
          <thead>
            <tr>
              <th className="w-10 border-b border-[color:var(--border-soft)] bg-[color:var(--surface-2)] px-[var(--row-pad-x)] py-2.5 text-left">
                <input
                  type="checkbox"
                  checked={sorted.length > 0 && selected.size === sorted.length}
                  onChange={selectAll}
                  className="accent-[color:var(--accent)] size-3.5"
                />
              </th>
              <Th onClick={() => toggleSort("name")} sort={sort} k="name">Name</Th>
              <Th onClick={() => toggleSort("id")} sort={sort} k="id">ID</Th>
              <Th onClick={() => toggleSort("type")} sort={sort} k="type">Type</Th>
              <Th onClick={() => toggleSort("ami")} sort={sort} k="ami">AMI</Th>
              <Th onClick={() => toggleSort("state")} sort={sort} k="state">State</Th>
              <Th onClick={() => toggleSort("launchTime")} sort={sort} k="launchTime" right>
                Launched
              </Th>
              <Th onClick={() => toggleSort("publicIp")} sort={sort} k="publicIp" right>
                Public IP
              </Th>
              <th className="border-b border-[color:var(--border-soft)] bg-[color:var(--surface-2)]" />
            </tr>
          </thead>
          <tbody>
            {sorted.map((inst) => (
              <InstanceRowEl
                key={inst.id}
                inst={inst}
                selected={selected.has(inst.id)}
                onToggleSelect={() => toggleSelect(inst.id)}
                onTerminate={() => onTerminate(inst)}
                onSnippet={onSnippet ? () => onSnippet(inst) : undefined}
              />
            ))}
            {sorted.length === 0 && (
              <tr>
                <td
                  colSpan={9}
                  className="px-[var(--row-pad-x)] py-10 text-center text-[13px] text-[color:var(--text-muted)]"
                >
                  No instances match the current filters.
                </td>
              </tr>
            )}
          </tbody>
        </table>
        <div className="flex items-center justify-between border-t border-[color:var(--border-soft)] bg-[color:var(--bg-sunken)] px-3.5 py-2.5 text-[12px] text-[color:var(--text-muted)]">
          <span>
            <span className="tabular-nums">{sorted.length}</span>{" "}
            {sorted.length === 1 ? "instance" : "instances"} ·{" "}
            <span className="tabular-nums">{instances.filter((i) => i.state === "running").length}</span>{" "}
            running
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

function InstanceRowEl({
  inst,
  selected,
  onToggleSelect,
  onTerminate,
  onSnippet,
}: {
  inst: InstanceRow;
  selected: boolean;
  onToggleSelect: () => void;
  onTerminate: () => void;
  onSnippet?: () => void;
}) {
  const detailHref = `/ec2?instance=${encodeURIComponent(inst.id)}`;
  const token = stateToStatusToken(inst.state);

  return (
    <tr
      className="group/row border-b border-[color:var(--border-soft)] transition-colors last:border-b-0 hover:bg-[color:var(--surface-2)]"
      style={{ height: "var(--row-h)" }}
    >
      <td className="px-[var(--row-pad-x)]">
        <input
          type="checkbox"
          checked={selected}
          onChange={onToggleSelect}
          className="accent-[color:var(--accent)] size-3.5"
        />
      </td>
      <td className="px-[var(--row-pad-x)]">
        <div className="flex items-center gap-2.5 text-[13px]">
          <Server className="size-3.5 text-[color:var(--accent)]" />
          <Link
            href={detailHref}
            className="font-medium text-[color:var(--text)] hover:text-[color:var(--accent-text)]"
          >
            {inst.name}
          </Link>
        </div>
      </td>
      <td className="px-[var(--row-pad-x)]">
        <Link
          href={detailHref}
          className="font-mono text-[12.5px] text-[color:var(--text-1)] hover:text-[color:var(--accent-text)]"
        >
          {inst.id}
        </Link>
      </td>
      <td className="px-[var(--row-pad-x)]">
        <span className="inline-flex items-center rounded-[4px] border border-[color:var(--border-soft)] bg-[color:var(--surface-3)] px-1.5 py-0.5 text-[11px] font-medium text-[color:var(--text-1)]">
          {inst.type}
        </span>
      </td>
      <td className="px-[var(--row-pad-x)] text-[13px] text-[color:var(--text-muted)]">
        {inst.ami}
      </td>
      <td className="px-[var(--row-pad-x)]">
        <StateDot state={inst.state} />
      </td>
      <td className="px-[var(--row-pad-x)] text-right text-[12.5px] tabular-nums text-[color:var(--text-muted)]">
        {relTime(inst.launchTime)}
      </td>
      <td className="px-[var(--row-pad-x)] text-right">
        {inst.publicIp ? (
          <span className="font-mono text-[12.5px] text-[color:var(--text-1)]">{inst.publicIp}</span>
        ) : (
          <span className="text-[color:var(--text-faint)]">—</span>
        )}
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
                  aria-label="Terminate"
                  onClick={onTerminate}
                  className="text-[color:var(--err)] hover:text-[color:var(--err)]"
                >
                  <Trash2 className="size-3.5" />
                </Button>
              }
            />
            <TooltipContent side="top">Terminate</TooltipContent>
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
              <DropdownMenuItem onClick={onSnippet}>SDK snippet</DropdownMenuItem>
              <DropdownMenuItem
                className="text-[color:var(--err)] focus:text-[color:var(--err)]"
                onClick={onTerminate}
              >
                <Trash2 className="size-3.5" />
                Terminate…
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </span>
      </td>
    </tr>
  );
}

function BulkActionsBar({
  selected,
  onDone,
}: {
  selected: InstanceRow[];
  onDone: () => void;
}) {
  const running = selected.filter((i) => i.state === "running");
  const stopped = selected.filter((i) => i.state === "stopped");

  return (
    <div className="inline-flex items-center gap-1.5 rounded-[7px] border border-[color:var(--border-soft)] bg-[color:var(--surface-2)] px-2 py-1 text-[12px]">
      <span className="text-[color:var(--text-muted)]">
        <span className="tabular-nums font-semibold text-[color:var(--text)]">{selected.length}</span> selected
      </span>
      <span className="mx-1 h-3.5 w-px bg-[color:var(--border-soft)]" />
      <Button
        variant="ghost"
        size="icon-xs"
        aria-label="Start selected"
        disabled={stopped.length === 0}
        onClick={() => {
          toast.info("Bulk start", { description: `Starting ${stopped.length} instance(s)` });
          onDone();
        }}
      >
        <Play className="size-3" />
      </Button>
      <Button
        variant="ghost"
        size="icon-xs"
        aria-label="Stop selected"
        disabled={running.length === 0}
        onClick={() => {
          toast.info("Bulk stop", { description: `Stopping ${running.length} instance(s)` });
          onDone();
        }}
      >
        <Pause className="size-3" />
      </Button>
      <Button
        variant="ghost"
        size="icon-xs"
        aria-label="Reboot selected"
        disabled={running.length === 0}
        onClick={() => {
          toast.info("Bulk reboot", { description: `Rebooting ${running.length} instance(s)` });
          onDone();
        }}
      >
        <RotateCw className="size-3" />
      </Button>
      <Button
        variant="ghost"
        size="icon-xs"
        aria-label="Terminate selected"
        className="text-[color:var(--err)] hover:text-[color:var(--err)]"
        onClick={() => {
          toast.info("Bulk terminate", { description: `Terminating ${selected.length} instance(s)` });
          onDone();
        }}
      >
        <Trash2 className="size-3" />
      </Button>
    </div>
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
