import { EC2Client } from "@aws-sdk/client-ec2";
import { useMemo } from "react";
import { useEndpoint } from "@/components/endpoint-provider";

const DUMMY_CREDENTIALS = {
  accessKeyId: "test",
  secretAccessKey: "test",
};

/**
 * Memoized EC2 client bound to the current endpoint + region. Used for VPC,
 * subnet, security group, and instance describe operations.
 *
 * Imported only from the EC2-route hooks (use-vpcs, use-security-groups,
 * use-used-by-instances, …) so the @aws-sdk/client-ec2 chunk stays off the
 * global first-load. Do not import this from app-shell components (Sidebar,
 * TopBar, CommandPalette) — that would pull the SDK into the shared chunk.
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
