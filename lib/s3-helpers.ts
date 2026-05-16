/**
 * Pure helpers for the S3 surface — file type detection, byte / date
 * formatting. Kept tiny and dependency-free so future Phase 5 unit tests
 * can exercise them without React.
 */

export type ObjectType =
  | "folder"
  | "image"
  | "json"
  | "text"
  | "code"
  | "video"
  | "zip"
  | "file";

const TYPE_BY_EXT: Record<string, ObjectType> = {
  png: "image", jpg: "image", jpeg: "image", gif: "image", webp: "image",
  svg: "image", ico: "image", bmp: "image", avif: "image",
  json: "json", jsonl: "json",
  txt: "text", md: "text", log: "text", csv: "text", tsv: "text", yaml: "text", yml: "text",
  js: "code", ts: "code", tsx: "code", jsx: "code", py: "code", rb: "code",
  go: "code", rs: "code", sh: "code", sql: "code", html: "code", css: "code",
  java: "code", kt: "code", php: "code", c: "code", cpp: "code", h: "code",
  mp4: "video", mov: "video", webm: "video", mkv: "video", avi: "video", flv: "video",
  zip: "zip", tar: "zip", gz: "zip", "7z": "zip", rar: "zip", bz2: "zip",
};

export function detectObjectType(name: string): ObjectType {
  if (name.endsWith("/")) return "folder";
  const dot = name.lastIndexOf(".");
  if (dot === -1 || dot === name.length - 1) return "file";
  const ext = name.slice(dot + 1).toLowerCase();
  return TYPE_BY_EXT[ext] ?? "file";
}

export function fmtBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  return `${(bytes / 1024 / 1024 / 1024).toFixed(2)} GB`;
}

export function fmtRelative(date: Date | undefined, now = new Date()): string {
  if (!date) return "—";
  const diff = (now.getTime() - date.getTime()) / 1000;
  if (diff < 60) return `${Math.floor(diff)}s ago`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  if (diff < 86400 * 7) return `${Math.floor(diff / 86400)}d ago`;
  return date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

/** Folder display name — `images/2024/` → `2024`. */
export function folderName(prefix: string, parentPrefix: string): string {
  const rel = prefix.startsWith(parentPrefix)
    ? prefix.slice(parentPrefix.length)
    : prefix;
  return rel.replace(/\/+$/, "");
}
