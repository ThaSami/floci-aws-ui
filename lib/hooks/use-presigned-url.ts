"use client";

import { useCallback } from "react";
import {
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { useS3PresignClient } from "@/lib/aws/clients";

export type PresignMethod = "GET" | "PUT" | "DELETE";

/**
 * Generate a presigned URL for the given object. Uses the displayEndpoint-
 * bound client (not the proxy) so the URL is paste-into-curl friendly.
 *
 * All signing happens locally — the AWS SDK constructs the canonical
 * request, signs with our dummy creds, and returns the URL. Nothing leaves
 * the user's machine until they actually fetch the URL.
 */
export function usePresignedUrlGenerator() {
  const client = useS3PresignClient();
  return useCallback(
    async ({
      bucket,
      key,
      method,
      expiresIn,
    }: {
      bucket: string;
      key: string;
      method: PresignMethod;
      /** Seconds. AWS allows up to 7 days (604800 s) per real S3. */
      expiresIn: number;
    }): Promise<string> => {
      const cmd =
        method === "GET"
          ? new GetObjectCommand({ Bucket: bucket, Key: key })
          : method === "PUT"
            ? new PutObjectCommand({ Bucket: bucket, Key: key })
            : new DeleteObjectCommand({ Bucket: bucket, Key: key });
      return getSignedUrl(client, cmd, { expiresIn });
    },
    [client],
  );
}
