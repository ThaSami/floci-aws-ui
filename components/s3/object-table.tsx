"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  File as FileIcon,
  FileArchive,
  FileCode,
  FileImage,
  FileJson,
  FileText,
  FileVideo,
  Folder,
  Link2,
  type LucideIcon,
  MoreHorizontal,
  Search,
  Terminal,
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
import type { ObjectListing, ObjectRow } from "@/lib/hooks/use-objects";
import {
  detectObjectType,
  fmtBytes,
  fmtRelative,
  folderName,
  type ObjectType,
} from "@/lib/s3-helpers";
import { useEndpoint } from "@/components/endpoint-provider";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

type SortKey = "name" | "size" | "modified" | "storage";
type SortDir = "asc" | "desc";

const ICON_BY_TYPE: Record<ObjectType, LucideIcon> = {
  folder: Folder,
  image: FileImage,
  json: FileJson,
  text: FileText,
  code: FileCode,
  video: FileVideo,
  zip: FileArchive,
  file: FileIcon,
};

interface Row {
  kind: "folder" | "object";
  name: string;
  key: string; // full key (for objects) or full prefix (for folders)
  type: ObjectType;
  size?: number;
  modified?: Date;
  storageClass?: string;
}

export function ObjectTable({
  bucket,
  prefix,
  listing,
  onSelectObject,
  onPresignObject,
}: {
  bucket: string;
  prefix: string;
  listing: ObjectListing;
  onSelectObject: (key: string) => void;
  onPresignObject: (key: string) => void;
}) {
  const { displayEndpoint } = useEndpoint();
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<{ key: SortKey; dir: SortDir }>({
    key: "name",
    dir: "asc",
  });

  const rows: Row[] = useMemo(() => {
    const folderRows: Row[] = listing.folders.map((p) => ({
      kind: "folder",
      key: p,
      name: folderName(p, prefix),
      type: "folder",
    }));
    const objectRows: Row[] = listing.objects.map((o: ObjectRow) => ({
      kind: "object",
      key: o.key,
      name: o.name,
      type: detectObjectType(o.name),
      size: o.size,
      modified: o.lastModified,
      storageClass: o.storageClass,
    }));
    return [...folderRows, ...objectRows];
  }, [listing, prefix]);

  const filtered = useMemo(() => {
    if (!search) return rows;
    const q = search.toLowerCase();
    return rows.filter((r) => r.name.toLowerCase().includes(q));
  }, [rows, search]);

  // Folders always sort first. Within each group, apply the requested sort.
  const sorted = useMemo(() => {
    const compare = (a: Row, b: Row): number => {
      let av: string | number = "";
      let bv: string | number = "";
      if (sort.key === "name") {
        av = a.name;
        bv = b.name;
      } else if (sort.key === "size") {
        av = a.size ?? -1;
        bv = b.size ?? -1;
      } else if (sort.key === "modified") {
        av = a.modified?.getTime() ?? 0;
        bv = b.modified?.getTime() ?? 0;
      } else {
        av = a.storageClass ?? "";
        bv = b.storageClass ?? "";
      }
      if (av < bv) return sort.dir === "asc" ? -1 : 1;
      if (av > bv) return sort.dir === "asc" ? 1 : -1;
      return 0;
    };
    const folders = filtered.filter((r) => r.kind === "folder").sort(compare);
    const objects = filtered.filter((r) => r.kind === "object").sort(compare);
    return [...folders, ...objects];
  }, [filtered, sort]);

  const toggleSort = (key: SortKey) =>
    setSort((s) =>
      s.key === key ? { key, dir: s.dir === "asc" ? "desc" : "asc" } : { key, dir: "asc" },
    );

  const copyKey = (key: string) => {
    void navigator.clipboard.writeText(key);
    toast.success("Key copied", { description: key });
  };

  const copyUrl = (key: string) => {
    const url = `${displayEndpoint}/${bucket}/${key}`;
    void navigator.clipboard.writeText(url);
    toast.success("URL copied", { description: url });
  };

  const hrefForFolder = (p: string) =>
    `/s3?bucket=${encodeURIComponent(bucket)}&prefix=${encodeURIComponent(p)}`;

  return (
    <div className="flex flex-col gap-3.5">
      <div className="flex items-center gap-2.5">
        <div className="flex h-8 min-w-[280px] items-center gap-1.5 rounded-[7px] border border-[color:var(--border)] bg-[color:var(--surface)] pl-2 pr-1.5">
          <Search className="size-3.5 text-[color:var(--text-muted)]" />
          <input
            type="text"
            placeholder="Filter in this folder…"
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
          <span className="tabular-nums">{listing.folders.length}</span>{" "}
          {listing.folders.length === 1 ? "folder" : "folders"} ·{" "}
          <span className="tabular-nums">{listing.objects.length}</span>{" "}
          {listing.objects.length === 1 ? "object" : "objects"}
          {listing.isTruncated && (
            <span className="ml-1 text-[color:var(--warn)]">· truncated</span>
          )}
        </div>
      </div>

      <div className="overflow-hidden rounded-[12px] border border-[color:var(--border-soft)] bg-[color:var(--surface)] shadow-[var(--shadow-1)]">
        <table className="w-full border-collapse">
          <thead>
            <tr>
              <Th onClick={() => toggleSort("name")} sort={sort} k="name">
                Name
              </Th>
              <Th onClick={() => toggleSort("size")} sort={sort} k="size" right>
                Size
              </Th>
              <Th onClick={() => toggleSort("modified")} sort={sort} k="modified">
                Last modified
              </Th>
              <Th onClick={() => toggleSort("storage")} sort={sort} k="storage">
                Storage class
              </Th>
              <th className="border-b border-[color:var(--border-soft)] bg-[color:var(--surface-2)]" />
            </tr>
          </thead>
          <tbody>
            {sorted.map((r) => {
              const Icon = ICON_BY_TYPE[r.type];
              const isFolder = r.kind === "folder";
              return (
                <tr
                  key={r.kind + ":" + r.key}
                  className="group/row cursor-pointer border-b border-[color:var(--border-soft)] transition-colors last:border-b-0 hover:bg-[color:var(--surface-2)]"
                  style={{ height: "var(--row-h)" }}
                  onClick={() => (isFolder ? null : onSelectObject(r.key))}
                >
                  <td className="px-[var(--row-pad-x)]">
                    <div className="flex items-center gap-2.5 text-[13px]">
                      <Icon className="fci-otype size-3.5" data-type={r.type} />
                      {isFolder ? (
                        <Link
                          href={hrefForFolder(r.key)}
                          className="font-medium text-[color:var(--text)] hover:text-[color:var(--accent-text)]"
                          onClick={(e) => e.stopPropagation()}
                        >
                          {r.name}/
                        </Link>
                      ) : (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectObject(r.key);
                          }}
                          className="text-left font-medium text-[color:var(--text)] hover:text-[color:var(--accent-text)]"
                        >
                          {r.name}
                        </button>
                      )}
                    </div>
                  </td>
                  <td className="px-[var(--row-pad-x)] text-right text-[13px] tabular-nums text-[color:var(--text-muted)]">
                    {r.kind === "folder" ? "—" : fmtBytes(r.size ?? 0)}
                  </td>
                  <td className="px-[var(--row-pad-x)] text-[13px] tabular-nums text-[color:var(--text-muted)]">
                    {r.kind === "folder" ? "—" : fmtRelative(r.modified)}
                  </td>
                  <td className="px-[var(--row-pad-x)]">
                    {r.kind === "folder" ? (
                      <span className="text-[12px] text-[color:var(--text-faint)]">—</span>
                    ) : (
                      <span className="fci-storage" data-class={r.storageClass}>
                        {r.storageClass}
                      </span>
                    )}
                  </td>
                  <td className="px-2.5 text-right" onClick={(e) => e.stopPropagation()}>
                    {r.kind === "object" && (
                      <span className="inline-flex translate-x-1 items-center gap-0.5 opacity-0 transition-all group-hover/row:translate-x-0 group-hover/row:opacity-100">
                        <Tooltip>
                          <TooltipTrigger
                            render={
                              <Button
                                variant="ghost"
                                size="icon-sm"
                                aria-label="Generate presigned URL"
                                onClick={() => onPresignObject(r.key)}
                              >
                                <Link2 className="size-3.5" />
                              </Button>
                            }
                          />
                          <TooltipContent side="top">Generate presigned URL</TooltipContent>
                        </Tooltip>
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
                            <DropdownMenuItem onClick={() => onSelectObject(r.key)}>
                              Open details
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => copyKey(r.key)}>
                              Copy key
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => copyUrl(r.key)}>
                              Copy URL
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}
            {sorted.length === 0 && (
              <tr>
                <td
                  colSpan={5}
                  className="px-[var(--row-pad-x)] py-10 text-center text-[13px] text-[color:var(--text-muted)]"
                >
                  {search ? (
                    <>
                      Nothing matches <b className="text-[color:var(--text)]">{search}</b> in this folder.
                    </>
                  ) : prefix ? (
                    <>This folder is empty.</>
                  ) : (
                    <>This bucket is empty.</>
                  )}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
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
