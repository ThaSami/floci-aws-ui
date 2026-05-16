"use client";

import {
  GetBucketEncryptionCommand,
  GetBucketVersioningCommand,
  GetPublicAccessBlockCommand,
  ListObjectsV2Command,
} from "@aws-sdk/client-s3";
import { useQuery } from "@tanstack/react-query";
import { useS3Client } from "@/lib/aws/clients";

export type VersioningState = "Enabled" | "Suspended" | "Disabled";

export interface EncryptionState {
  enabled: boolean;
  algorithm?: string;
  kmsKeyId?: string;
}

export interface PublicAccessState {
  blocked: boolean;
  configured: boolean;
}

export interface BucketStats {
  objectCount: number;
  totalSize: number;
  truncated: boolean;
  versioning: VersioningState;
  encryption: EncryptionState;
  publicAccess: PublicAccessState;
}

const COUNT_PAGE_CAP = 5; // 5 * 1000 keys max — fast, capped, and good enough for "stats strip".

/**
 * Aggregate stats for the bucket detail header. The expensive piece is the
 * object count/size — we page ListObjectsV2 up to COUNT_PAGE_CAP times. If
 * the bucket has more than that, the `truncated` flag is set and the UI
 * shows e.g. `5000+`.
 *
 * Configuration calls (versioning / encryption / public access) are tolerant
 * of "not configured" errors that real S3 raises and Floci may mirror; we
 * map those to sensible defaults rather than failing the whole query.
 */
export function useBucketStats(bucket: string) {
  const s3 = useS3Client();
  return useQuery<BucketStats>({
    queryKey: ["s3", "stats", bucket],
    queryFn: async ({ signal }): Promise<BucketStats> => {
      let count = 0;
      let size = 0;
      let token: string | undefined;
      let truncated = false;
      for (let i = 0; i < COUNT_PAGE_CAP; i++) {
        const res = await s3.send(
          new ListObjectsV2Command({
            Bucket: bucket,
            MaxKeys: 1000,
            ContinuationToken: token,
          }),
          { abortSignal: signal },
        );
        for (const o of res.Contents ?? []) {
          count++;
          size += o.Size ?? 0;
        }
        if (!res.IsTruncated) {
          token = undefined;
          break;
        }
        token = res.NextContinuationToken;
        if (i === COUNT_PAGE_CAP - 1) truncated = true;
      }

      const [versioning, encryption, publicAccess] = await Promise.all([
        s3
          .send(new GetBucketVersioningCommand({ Bucket: bucket }), { abortSignal: signal })
          .then<VersioningState>((res) => (res.Status as VersioningState) ?? "Disabled")
          .catch(() => "Disabled" as VersioningState),
        s3
          .send(new GetBucketEncryptionCommand({ Bucket: bucket }), { abortSignal: signal })
          .then<EncryptionState>((res) => {
            const rule = res.ServerSideEncryptionConfiguration?.Rules?.[0];
            const sse = rule?.ApplyServerSideEncryptionByDefault;
            if (!sse) return { enabled: false };
            return {
              enabled: true,
              algorithm: sse.SSEAlgorithm,
              kmsKeyId: sse.KMSMasterKeyID,
            };
          })
          .catch(() => ({ enabled: false }) as EncryptionState),
        s3
          .send(new GetPublicAccessBlockCommand({ Bucket: bucket }), { abortSignal: signal })
          .then<PublicAccessState>((res) => {
            const cfg = res.PublicAccessBlockConfiguration;
            if (!cfg) return { blocked: false, configured: false };
            const blocked =
              !!cfg.BlockPublicAcls &&
              !!cfg.BlockPublicPolicy &&
              !!cfg.IgnorePublicAcls &&
              !!cfg.RestrictPublicBuckets;
            return { blocked, configured: true };
          })
          .catch(() => ({ blocked: false, configured: false }) as PublicAccessState),
      ]);

      return {
        objectCount: count,
        totalSize: size,
        truncated,
        versioning,
        encryption,
        publicAccess,
      };
    },
    staleTime: 60_000,
    enabled: !!bucket,
  });
}
