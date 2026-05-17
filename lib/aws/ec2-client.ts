"use client";

import { EC2Client } from "@aws-sdk/client-ec2";
import { useMemo } from "react";
import { useEndpoint } from "@/components/endpoint-provider";

const DUMMY_CREDENTIALS = {
  accessKeyId: "test",
  secretAccessKey: "test",
};

/**
 * Memoized EC2 client bound to the current endpoint + region.
 * Lives in its own file so the EC2 SDK stays out of the global bundle.
 * Never add EC2 imports to lib/aws/clients.ts (S3/SQS share that file).
 */
export function useEc2Client(): EC2Client {
  const { httpTarget, region } = useEndpoint();
  return useMemo(
    () =>
      new EC2Client({
        endpoint: httpTarget,
        region,
        credentials: DUMMY_CREDENTIALS,
      }),
    [httpTarget, region],
  );
}
