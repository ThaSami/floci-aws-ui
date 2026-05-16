"use client";

import { useRef, useState } from "react";
import { Upload } from "lucide-react";

/**
 * Always-visible drop target wrapping the table / empty state. Uses a
 * dragCounter ref because dragenter/dragleave fire on every child element,
 * so a naive boolean would flicker as the cursor crosses interior nodes.
 * The overlay only renders while a drag is active; pointer-events stay
 * disabled for everything below it during drag.
 */
export function UploadZone({
  bucket,
  prefix,
  onFiles,
  children,
}: {
  bucket: string;
  prefix: string;
  onFiles: (files: File[]) => void;
  children: React.ReactNode;
}) {
  const [dragging, setDragging] = useState(false);
  const counter = useRef(0);

  const hasFiles = (e: React.DragEvent) =>
    Array.from(e.dataTransfer?.types ?? []).includes("Files");

  return (
    <div
      onDragEnter={(e) => {
        if (!hasFiles(e)) return;
        e.preventDefault();
        counter.current++;
        if (counter.current === 1) setDragging(true);
      }}
      onDragLeave={(e) => {
        if (!hasFiles(e)) return;
        e.preventDefault();
        counter.current = Math.max(0, counter.current - 1);
        if (counter.current === 0) setDragging(false);
      }}
      onDragOver={(e) => {
        if (hasFiles(e)) e.preventDefault();
      }}
      onDrop={(e) => {
        if (!hasFiles(e)) return;
        e.preventDefault();
        counter.current = 0;
        setDragging(false);
        const files = Array.from(e.dataTransfer.files);
        if (files.length > 0) onFiles(files);
      }}
      className="relative"
    >
      {children}
      {dragging && (
        <div
          className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center rounded-[12px] border-2 border-dashed border-[color:var(--accent)]"
          style={{
            background:
              "color-mix(in oklab, var(--accent) 8%, transparent)",
          }}
        >
          <div className="flex items-center gap-3 rounded-[10px] border border-[color:var(--accent-soft-border)] bg-[color:var(--elevated)] px-4 py-3 shadow-[var(--shadow-pop)]">
            <span className="grid size-8 place-items-center rounded-[8px] bg-[color:var(--accent-soft)] text-[color:var(--accent-text)]">
              <Upload className="size-4" />
            </span>
            <div>
              <div className="text-[14px] font-semibold leading-none text-[color:var(--text)]">
                Drop to upload
              </div>
              <div className="mt-1 font-mono text-[11.5px] text-[color:var(--text-muted)]">
                to {bucket}/{prefix || ""}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
