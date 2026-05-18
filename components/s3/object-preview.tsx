"use client";

import { useEffect, useState } from "react";
import { Download, FileX, PlayCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useObjectPreview, isPreviewEligible } from "@/lib/hooks/use-object-detail";
import { detectObjectType, fmtBytes, type ObjectType } from "@/lib/s3-helpers";

export function ObjectPreview({
  bucket,
  objectKey,
  name,
  size,
  onDownload,
}: {
  bucket: string;
  objectKey: string;
  name: string;
  size?: number;
  onDownload: () => void;
}) {
  const type: ObjectType = detectObjectType(name);
  const eligible = isPreviewEligible(type, size);
  const { data, isPending, isError } = useObjectPreview(bucket, objectKey, type, size);

  // Image preview — manage the object URL's lifecycle here.
  // Synchronising with the browser's blob URL store is a correct effect use.
  const [imgUrl, setImgUrl] = useState<string | null>(null);
  useEffect(() => {
    if (data?.kind !== "image") {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- legit: blob URL lifecycle sync
      setImgUrl(null);
      return;
    }
    const url = URL.createObjectURL(data.blob);
    setImgUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [data]);

  if (!eligible) {
    return (
      <Placeholder
        icon={type === "video" ? PlayCircle : FileX}
        title={
          type === "video"
            ? "Video preview not inline yet"
            : type === "zip"
              ? "Archive preview not supported"
              : size !== undefined && size > 0
                ? "File is too large to preview inline"
                : "No inline preview available"
        }
        sub={size !== undefined ? `${name} · ${fmtBytes(size)}` : name}
        onDownload={onDownload}
      />
    );
  }

  if (isPending) {
    return (
      <div className="flex flex-col gap-2 rounded-[10px] border border-[color:var(--border-soft)] bg-[color:var(--bg-sunken)] p-3">
        <Skeleton className="h-4 w-32" />
        <Skeleton className="h-3 w-full" />
        <Skeleton className="h-3 w-5/6" />
        <Skeleton className="h-3 w-4/6" />
      </div>
    );
  }

  if (isError || !data) {
    return (
      <Placeholder
        icon={FileX}
        title="Preview failed"
        sub="Floci returned an error fetching the object body."
        onDownload={onDownload}
      />
    );
  }

  if (data.kind === "image") {
    return (
      <div className="overflow-hidden rounded-[10px] border border-[color:var(--border-soft)] bg-[var(--checker)] bg-[length:16px_16px]"
        style={{
          backgroundImage:
            "linear-gradient(45deg, var(--surface-3) 25%, transparent 25%, transparent 75%, var(--surface-3) 75%, var(--surface-3)), linear-gradient(45deg, var(--surface-3) 25%, transparent 25%, transparent 75%, var(--surface-3) 75%, var(--surface-3))",
          backgroundPosition: "0 0, 8px 8px",
        }}
      >
        {imgUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={imgUrl}
            alt={name}
            className="mx-auto block max-h-[360px] w-auto max-w-full"
          />
        )}
      </div>
    );
  }

  // text or json
  return (
    <pre className="max-h-[360px] overflow-auto rounded-[10px] border border-[color:var(--border-soft)] bg-[color:var(--bg-sunken)] px-3.5 py-2.5 font-mono text-[12px] leading-[1.55] text-[color:var(--text-1)]">
      {data.text}
    </pre>
  );
}

function Placeholder({
  icon: Icon,
  title,
  sub,
  onDownload,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  sub?: string;
  onDownload?: () => void;
}) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-[10px] border border-dashed border-[color:var(--border)] bg-[color:var(--bg-sunken)] px-4 py-8 text-center">
      <span className="grid size-10 place-items-center rounded-lg bg-[color:var(--surface-3)] text-[color:var(--text-muted)]">
        <Icon className="size-4" />
      </span>
      <div>
        <div className="text-[13px] font-medium text-[color:var(--text-1)]">{title}</div>
        {sub && (
          <div className="mt-1 text-[11.5px] font-mono text-[color:var(--text-muted)]">
            {sub}
          </div>
        )}
      </div>
      {onDownload && (
        <Button variant="outline" size="sm" onClick={onDownload}>
          <Download className="size-3.5" />
          Download
        </Button>
      )}
    </div>
  );
}
