"use client";

import {
  type BucketLocationConstraint,
  CreateBucketCommand,
  DeleteBucketCommand,
  GetBucketLocationCommand,
  ListBucketsCommand,
} from "@aws-sdk/client-s3";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useS3Client } from "@/lib/aws/clients";

export interface BucketRow {
  name: string;
  createdAt?: Date;
  region: string;
}

const BUCKETS_KEY = ["s3", "buckets"] as const;

export function useBuckets() {
  const s3 = useS3Client();
  return useQuery({
    queryKey: BUCKETS_KEY,
    queryFn: async ({ signal }): Promise<BucketRow[]> => {
      const list = await s3.send(new ListBucketsCommand({}), { abortSignal: signal });
      const buckets = list.Buckets ?? [];
      // Region per bucket in parallel — single cheap call per bucket. Floci
      // returns the LocationConstraint that the create call used (or "" for
      // us-east-1, mirroring real S3).
      const rows = await Promise.all(
        buckets.map(async (b): Promise<BucketRow> => {
          const name = b.Name ?? "";
          let region = "us-east-1";
          try {
            const loc = await s3.send(
              new GetBucketLocationCommand({ Bucket: name }),
              { abortSignal: signal },
            );
            // LocationConstraint is "" for us-east-1 and the region code otherwise.
            const constraint = loc.LocationConstraint;
            if (constraint && typeof constraint === "string") region = constraint;
          } catch {
            // Stat failures are silent — fall back to us-east-1.
          }
          return {
            name,
            createdAt: b.CreationDate,
            region,
          };
        }),
      );
      return rows;
    },
    staleTime: 30_000,
  });
}

export function useCreateBucket() {
  const s3 = useS3Client();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ name, region }: { name: string; region: string }) => {
      // CreateBucketConfiguration must be omitted for us-east-1 (real S3 rule;
      // Floci is forgiving but we match AWS behavior).
      const useConstraint = region && region !== "us-east-1";
      await s3.send(
        new CreateBucketCommand({
          Bucket: name,
          ...(useConstraint
            ? {
                CreateBucketConfiguration: {
                  LocationConstraint: region as BucketLocationConstraint,
                },
              }
            : {}),
        }),
      );
      return { name, region };
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: BUCKETS_KEY });
    },
  });
}

export function useDeleteBucket() {
  const s3 = useS3Client();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (name: string) => {
      await s3.send(new DeleteBucketCommand({ Bucket: name }));
      return name;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: BUCKETS_KEY });
    },
  });
}
