import { S3Client } from "@aws-sdk/client-s3";
import { SQSClient } from "@aws-sdk/client-sqs";
import { useMemo } from "react";
import { useEndpoint } from "@/components/endpoint-provider";

const DUMMY_CREDENTIALS = {
  accessKeyId: "test",
  secretAccessKey: "test",
};

/**
 * Memoized S3 client bound to the current endpoint + region. Uses path-style
 * addressing (Floci can't do virtual-host style) and the same-origin proxy as
 * the configured HTTP target.
 */
export function useS3Client(): S3Client {
  const { httpTarget, region } = useEndpoint();
  return useMemo(
    () =>
      new S3Client({
        endpoint: httpTarget,
        forcePathStyle: true,
        region,
        credentials: DUMMY_CREDENTIALS,
      }),
    [httpTarget, region],
  );
}

/**
 * Memoized SQS client bound to the current endpoint + region.
 */
export function useSqsClient(): SQSClient {
  const { httpTarget, region } = useEndpoint();
  return useMemo(
    () =>
      new SQSClient({
        endpoint: httpTarget,
        region,
        credentials: DUMMY_CREDENTIALS,
      }),
    [httpTarget, region],
  );
}

/**
 * Second S3 client bound to the **user-facing** endpoint (displayEndpoint),
 * not the same-origin proxy. Used for presigned URL generation: the signed
 * URL needs to point at where Floci actually listens so users can paste it
 * into curl / share it / etc. With FLOCI_AUTH_VALIDATE_SIGNATURES=true the
 * canonical request's host must match, so we sign against the real host.
 */
export function useS3PresignClient(): S3Client {
  const { displayEndpoint, region } = useEndpoint();
  return useMemo(
    () =>
      new S3Client({
        endpoint: displayEndpoint,
        forcePathStyle: true,
        region,
        credentials: DUMMY_CREDENTIALS,
      }),
    [displayEndpoint, region],
  );
}
