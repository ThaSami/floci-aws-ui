"use client";

import { ListObjectsV2Command } from "@aws-sdk/client-s3";
import { useQuery } from "@tanstack/react-query";
import { useS3Client } from "@/lib/aws/clients";

export interface ObjectRow {
  /** Full object key (e.g. `avatars/alex.png`). */
  key: string;
  /** Display name — last segment of the key. */
  name: string;
  size: number;
  lastModified?: Date;
  storageClass: string;
  etag?: string;
}

export interface ObjectListing {
  folders: string[]; // child prefixes, each ending with `/`
  objects: ObjectRow[];
  isTruncated: boolean;
}

export function useObjects(bucket: string, prefix: string) {
  const s3 = useS3Client();
  return useQuery({
    queryKey: ["s3", "objects", bucket, prefix],
    queryFn: async ({ signal }): Promise<ObjectListing> => {
      const res = await s3.send(
        new ListObjectsV2Command({
          Bucket: bucket,
          Prefix: prefix || undefined,
          Delimiter: "/",
          MaxKeys: 1000,
        }),
        { abortSignal: signal },
      );
      const folders = (res.CommonPrefixes ?? [])
        .map((p) => p.Prefix)
        .filter((p): p is string => !!p);
      const objects: ObjectRow[] = (res.Contents ?? [])
        // S3 sometimes returns the prefix itself as a 0-byte placeholder.
        .filter((o) => o.Key && o.Key !== prefix)
        .map((o) => ({
          key: o.Key!,
          name: o.Key!.slice(prefix.length),
          size: o.Size ?? 0,
          lastModified: o.LastModified,
          storageClass: o.StorageClass ?? "STANDARD",
          etag: o.ETag?.replaceAll('"', ""),
        }));
      return {
        folders,
        objects,
        isTruncated: !!res.IsTruncated,
      };
    },
    staleTime: 15_000,
    enabled: !!bucket,
  });
}
