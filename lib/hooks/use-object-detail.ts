"use client";

import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  type HeadObjectCommandOutput,
  type S3Client,
} from "@aws-sdk/client-s3";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useS3Client } from "@/lib/aws/clients";
import type { ObjectType } from "@/lib/s3-helpers";

const PREVIEW_MAX_TEXT_BYTES = 100 * 1024;
const PREVIEW_MAX_IMAGE_BYTES = 5 * 1024 * 1024;

/** Whether a given (type, size) pair is eligible for inline preview. */
export function isPreviewEligible(type: ObjectType, size?: number): boolean {
  if (size === undefined) return false;
  if (type === "text" || type === "code" || type === "json") {
    return size <= PREVIEW_MAX_TEXT_BYTES;
  }
  if (type === "image") return size <= PREVIEW_MAX_IMAGE_BYTES;
  return false;
}

export function useObjectHead(bucket: string, key: string | null) {
  const s3 = useS3Client();
  return useQuery<HeadObjectCommandOutput>({
    queryKey: ["s3", "head", bucket, key],
    queryFn: async ({ signal }) => {
      return s3.send(new HeadObjectCommand({ Bucket: bucket, Key: key! }), {
        abortSignal: signal,
      });
    },
    enabled: !!bucket && !!key,
    staleTime: 30_000,
  });
}

export type ObjectPreviewData =
  | { kind: "text"; text: string }
  | { kind: "json"; text: string }
  | { kind: "image"; blob: Blob };

export function useObjectPreview(
  bucket: string,
  key: string | null,
  type: ObjectType,
  size: number | undefined,
) {
  const s3 = useS3Client();
  const eligible = !!key && isPreviewEligible(type, size);

  return useQuery<ObjectPreviewData>({
    queryKey: ["s3", "preview", bucket, key, type],
    queryFn: async ({ signal }): Promise<ObjectPreviewData> => {
      const res = await s3.send(
        new GetObjectCommand({ Bucket: bucket, Key: key! }),
        { abortSignal: signal },
      );
      const body = res.Body;
      if (!body) throw new Error("Empty body");

      if (type === "image") {
        const bytes = await body.transformToByteArray();
        const blob = new Blob([new Uint8Array(bytes)], {
          type: res.ContentType ?? "application/octet-stream",
        });
        return { kind: "image", blob };
      }

      const text = await body.transformToString();
      if (type === "json") {
        try {
          return { kind: "json", text: JSON.stringify(JSON.parse(text), null, 2) };
        } catch {
          return { kind: "text", text };
        }
      }
      return { kind: "text", text };
    },
    enabled: eligible,
    staleTime: 5 * 60 * 1000,
    retry: false,
  });
}

export function useDeleteObject() {
  const s3 = useS3Client();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ bucket, key }: { bucket: string; key: string }) => {
      await s3.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }));
      return { bucket, key };
    },
    onSuccess: ({ bucket }) => {
      void qc.invalidateQueries({ queryKey: ["s3", "objects", bucket] });
    },
  });
}

/**
 * Download an object as a Blob and trigger a browser download dialog. Used
 * directly from the detail sheet — not a hook, just a helper that needs the
 * already-memoized client passed in.
 */
export async function downloadObject(
  s3: S3Client,
  bucket: string,
  key: string,
  filename: string,
): Promise<void> {
  const res = await s3.send(new GetObjectCommand({ Bucket: bucket, Key: key }));
  const body = res.Body;
  if (!body) throw new Error("Empty body");
  const bytes = await body.transformToByteArray();
  const blob = new Blob([new Uint8Array(bytes)], {
    type: res.ContentType ?? "application/octet-stream",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  // Revoke after the click event finishes — browsers need the URL alive briefly.
  setTimeout(() => URL.revokeObjectURL(url), 1_000);
}
