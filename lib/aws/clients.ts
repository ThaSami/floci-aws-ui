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
