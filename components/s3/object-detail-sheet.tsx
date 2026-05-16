"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  Check,
  Copy,
  Download,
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
  Terminal,
  Trash2,
} from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ObjectPreview } from "@/components/s3/object-preview";
import { useS3Client } from "@/lib/aws/clients";
import { useEndpoint } from "@/components/endpoint-provider";
import {
  detectObjectType,
  fmtBytes,
  fmtRelative,
  type ObjectType,
} from "@/lib/s3-helpers";
import {
  downloadObject,
  useDeleteObject,
  useObjectHead,
} from "@/lib/hooks/use-object-detail";
import { mapError, toastError } from "@/lib/errors";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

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

export function ObjectDetailSheet({
  bucket,
  objectKey,
  onClose,
}: {
  bucket: string;
  objectKey: string | null;
  onClose: () => void;
}) {
  const open = !!objectKey;
  const s3 = useS3Client();
  const { displayEndpoint } = useEndpoint();
  const { data: head, isPending, isError, error } = useObjectHead(bucket, objectKey);
  const { mutate: delObject, isPending: deleting } = useDeleteObject();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [copied, setCopied] = useState<"key" | "url" | null>(null);

  const name = useMemo(() => {
    if (!objectKey) return "";
    const slash = objectKey.lastIndexOf("/");
    return slash >= 0 ? objectKey.slice(slash + 1) : objectKey;
  }, [objectKey]);

  const type = objectKey ? detectObjectType(objectKey) : "file";
  const Icon = ICON_BY_TYPE[type];

  const size = head?.ContentLength;
  const lastModified = head?.LastModified;
  const storageClass = head?.StorageClass ?? "STANDARD";
  const etag = head?.ETag?.replaceAll('"', "");
  const contentType = head?.ContentType;
  const objectUrl = objectKey ? `${displayEndpoint}/${bucket}/${objectKey}` : "";

  const onDownload = async () => {
    if (!objectKey) return;
    setDownloading(true);
    try {
      await downloadObject(s3, bucket, objectKey, name);
    } catch (err) {
      toastError(err);
    } finally {
      setDownloading(false);
    }
  };

  const copy = (value: string, what: "key" | "url") => {
    void navigator.clipboard.writeText(value);
    setCopied(what);
    setTimeout(() => setCopied(null), 1500);
    toast.success(what === "key" ? "Key copied" : "URL copied", { description: value });
  };

  const onDelete = () => {
    if (!objectKey) return;
    delObject(
      { bucket, key: objectKey },
      {
        onSuccess: () => {
          toast.success("Object deleted", { description: objectKey });
          setConfirmDelete(false);
          onClose();
        },
        onError: (err) => toastError(err),
      },
    );
  };

  return (
    <>
      <Sheet open={open} onOpenChange={(next) => !next && onClose()}>
        <SheetContent
          side="right"
          className="!w-[min(560px,100vw)] !max-w-[min(560px,100vw)] sm:!max-w-[min(560px,100vw)] gap-0 overflow-y-auto p-0"
        >
          <SheetHeader className="gap-3 border-b border-[color:var(--border-soft)] p-5 pr-12">
            <div className="flex items-start gap-3">
              <span
                className="grid size-9 shrink-0 place-items-center rounded-[8px] bg-[color:var(--surface-3)]"
              >
                <Icon className="fci-otype size-4.5" data-type={type} />
              </span>
              <div className="min-w-0 flex-1">
                <SheetTitle className="break-all font-mono text-[14px] leading-[1.3] font-medium">
                  {name || "Object"}
                </SheetTitle>
                <SheetDescription className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11.5px]">
                  {size !== undefined && (
                    <span className="font-mono tabular-nums text-[color:var(--text-1)]">
                      {fmtBytes(size)}
                    </span>
                  )}
                  {lastModified && (
                    <>
                      <span className="text-[color:var(--text-faint)]">·</span>
                      <span className="tabular-nums text-[color:var(--text-muted)]">
                        {fmtRelative(lastModified)}
                      </span>
                    </>
                  )}
                  <span className="text-[color:var(--text-faint)]">·</span>
                  <span className="fci-storage" data-class={storageClass}>
                    {storageClass}
                  </span>
                </SheetDescription>
              </div>
            </div>
            {/* Action row */}
            <div className="flex flex-wrap items-center gap-2">
              <Button onClick={onDownload} disabled={downloading || !head}>
                <Download className="size-3.5" />
                {downloading ? "Downloading…" : "Download"}
              </Button>
              <Button
                variant="outline"
                onClick={() =>
                  toast.info("Presigned URL dialog", {
                    description: "Lands in Phase 3c with method + TTL controls.",
                  })
                }
              >
                <Link2 className="size-3.5" />
                Generate presigned URL
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => objectKey && copy(objectKey, "key")}
              >
                {copied === "key" ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
                {copied === "key" ? "Copied" : "Copy key"}
              </Button>
              <span className="ml-auto inline-flex items-center gap-0.5">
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
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label="Delete object"
                  onClick={() => setConfirmDelete(true)}
                  className="text-[color:var(--err)] hover:bg-[color:var(--err-soft)]"
                >
                  <Trash2 className="size-3.5" />
                </Button>
              </span>
            </div>
          </SheetHeader>

          <div className="flex flex-col gap-5 p-5">
            <section>
              <SectionLabel>Preview</SectionLabel>
              {isError ? (
                <ErrorBlock error={error} />
              ) : isPending ? (
                <p className="text-[12.5px] text-[color:var(--text-muted)]">
                  Loading metadata…
                </p>
              ) : (
                objectKey && (
                  <ObjectPreview
                    bucket={bucket}
                    objectKey={objectKey}
                    name={name}
                    size={size}
                    onDownload={onDownload}
                  />
                )
              )}
            </section>

            <section>
              <SectionLabel>Metadata</SectionLabel>
              <div className="grid grid-cols-[120px_minmax(0,1fr)] gap-y-2 text-[12.5px]">
                <Row k="Key" v={objectKey ?? "—"} mono />
                <Row
                  k="Size"
                  v={
                    size !== undefined
                      ? `${fmtBytes(size)}${size > 1024 ? ` · ${size.toLocaleString()} B` : ""}`
                      : "—"
                  }
                />
                <Row
                  k="Last modified"
                  v={
                    lastModified
                      ? lastModified.toLocaleString(undefined, {
                          dateStyle: "medium",
                          timeStyle: "short",
                        })
                      : "—"
                  }
                />
                <Row k="Storage class" v={storageClass} />
                <Row k="ETag" v={etag ?? "—"} mono truncate />
                <Row k="Content-Type" v={contentType ?? "—"} mono />
                <Row
                  k="URL"
                  v={objectUrl}
                  mono
                  trailing={
                    objectUrl && (
                      <button
                        type="button"
                        onClick={() => copy(objectUrl, "url")}
                        aria-label="Copy URL"
                        className="text-[color:var(--text-faint)] transition-colors hover:text-[color:var(--text-1)]"
                      >
                        {copied === "url" ? (
                          <Check className="size-3" />
                        ) : (
                          <Copy className="size-3" />
                        )}
                      </button>
                    )
                  }
                />
              </div>
            </section>
          </div>
        </SheetContent>
      </Sheet>

      <Dialog open={confirmDelete} onOpenChange={setConfirmDelete}>
        <DialogContent className="max-w-[440px]">
          <DialogHeader>
            <div className="flex items-center gap-2.5">
              <span className="grid size-8 shrink-0 place-items-center rounded-lg border border-[color:color-mix(in_oklab,var(--err)_25%,var(--border))] bg-[color:var(--err-soft)] text-[color:var(--err)]">
                <AlertTriangle className="size-4" />
              </span>
              <DialogTitle>Delete object?</DialogTitle>
            </div>
            <DialogDescription>
              This permanently deletes{" "}
              <span className="font-mono text-[color:var(--text)]">{objectKey}</span> from{" "}
              <span className="font-mono text-[color:var(--text)]">{bucket}</span>.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="!bg-transparent sm:items-center">
            <Button variant="ghost" onClick={() => setConfirmDelete(false)} disabled={deleting}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={onDelete} disabled={deleting}>
              <Trash2 className="size-3.5" />
              {deleting ? "Deleting…" : "Delete object"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <h3 className="mb-2 text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[color:var(--text-muted)]">
      {children}
    </h3>
  );
}

function Row({
  k,
  v,
  mono,
  truncate,
  trailing,
}: {
  k: string;
  v: string;
  mono?: boolean;
  truncate?: boolean;
  trailing?: React.ReactNode;
}) {
  return (
    <>
      <span className="text-[color:var(--text-muted)]">{k}</span>
      <span
        className={cn(
          "flex items-center gap-2 break-all text-[color:var(--text)]",
          mono && "font-mono",
          truncate && "truncate",
        )}
      >
        <span className={cn(truncate && "truncate")}>{v}</span>
        {trailing}
      </span>
    </>
  );
}

function ErrorBlock({ error }: { error: unknown }) {
  const view = mapError(error);
  return (
    <div className="rounded-[10px] border border-[color:color-mix(in_oklab,var(--err)_25%,var(--border))] bg-[color:var(--err-soft)] p-3.5">
      <h4 className="text-[12.5px] font-semibold text-[color:var(--text)]">{view.title}</h4>
      <p className="mt-1 text-[11.5px] text-[color:var(--text-1)]">{view.description}</p>
      {view.hint && (
        <p className="mt-2 text-[11px] leading-[1.5] text-[color:var(--text-muted)]">
          {view.hint}
        </p>
      )}
    </div>
  );
}
