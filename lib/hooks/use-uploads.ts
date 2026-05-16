"use client";

import { useCallback, useState } from "react";
import { Upload } from "@aws-sdk/lib-storage";
import { useQueryClient } from "@tanstack/react-query";
import { useS3Client } from "@/lib/aws/clients";
import { toastError } from "@/lib/errors";
import { toast } from "sonner";

export type UploadStatus = "pending" | "uploading" | "done" | "error";

export interface UploadItem {
  id: string;
  bucket: string;
  key: string;
  filename: string;
  status: UploadStatus;
  loaded: number;
  total: number;
  error?: string;
}

const PART_SIZE = 5 * 1024 * 1024;
const QUEUE_SIZE = 4;
const AUTO_DISMISS_MS = 3_000;

function uid(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return Math.random().toString(36).slice(2);
}

/**
 * Upload queue for the S3 bucket detail. Each file dropped becomes an
 * UploadItem; lib-storage's Upload handles parts >5 MB transparently.
 * Done items auto-dismiss after a few seconds; errors stick around until
 * the user dismisses them.
 */
export function useUploads(bucket: string, prefix: string) {
  const s3 = useS3Client();
  const qc = useQueryClient();
  const [uploads, setUploads] = useState<UploadItem[]>([]);

  const update = (id: string, patch: Partial<UploadItem>) =>
    setUploads((prev) => prev.map((u) => (u.id === id ? { ...u, ...patch } : u)));

  const remove = (id: string) =>
    setUploads((prev) => prev.filter((u) => u.id !== id));

  const startOne = async (item: UploadItem, file: File) => {
    update(item.id, { status: "uploading" });
    try {
      const upload = new Upload({
        client: s3,
        params: {
          Bucket: item.bucket,
          Key: item.key,
          Body: file,
          ContentType: file.type || "application/octet-stream",
        },
        partSize: PART_SIZE,
        queueSize: QUEUE_SIZE,
        leavePartsOnError: false,
      });
      upload.on("httpUploadProgress", (p) => {
        update(item.id, {
          loaded: p.loaded ?? 0,
          total: p.total ?? file.size,
        });
      });
      await upload.done();
      update(item.id, { status: "done", loaded: file.size, total: file.size });
      toast.success("Uploaded", { description: item.key });
      void qc.invalidateQueries({ queryKey: ["s3", "objects", item.bucket] });
      void qc.invalidateQueries({ queryKey: ["s3", "stats", item.bucket] });
      setTimeout(() => remove(item.id), AUTO_DISMISS_MS);
    } catch (err) {
      update(item.id, {
        status: "error",
        error: (err as Error).message ?? String(err),
      });
      toastError(err);
    }
  };

  const addFiles = useCallback(
    (files: File[]) => {
      if (files.length === 0) return;
      const items: UploadItem[] = files.map((f) => ({
        id: uid(),
        bucket,
        key: prefix + f.name,
        filename: f.name,
        status: "pending",
        loaded: 0,
        total: f.size,
      }));
      setUploads((prev) => [...prev, ...items]);
      // Start each upload — these run in parallel; lib-storage manages part
      // concurrency per file internally.
      items.forEach((item, i) => void startOne(item, files[i]));
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [bucket, prefix, s3],
  );

  const dismiss = useCallback((id: string) => remove(id), []);

  return { uploads, addFiles, dismiss };
}
