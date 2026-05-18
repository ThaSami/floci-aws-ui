import { toast } from "sonner";

export interface FlociErrorView {
  title: string;
  description: string;
  hint?: string;
}

/**
 * Map a thrown value to a user-friendly message that explains common Floci
 * quirks (CORS not enabled, connection refused, signature validation on, etc).
 *
 * Keep this in sync with FLOCI_QUIRKS.md as we discover more divergences.
 */
export function mapError(err: unknown): FlociErrorView {
  if (!err) {
    return { title: "Unexpected error", description: "Unknown failure." };
  }

  if (err instanceof Error) {
    const msg = err.message;
    const lower = msg.toLowerCase();

    const code =
      (err as { Code?: string; code?: string; name?: string }).Code ??
      (err as { code?: string }).code ??
      err.name;

    if (lower.includes("failed to fetch") || lower.includes("networkerror")) {
      return {
        title: "Network blocked",
        description: "The browser blocked the request to Floci.",
        hint:
          "In dev the Next.js proxy at /_floci/aws/* handles this. In prod the bundled nginx does. " +
          "If you're calling Floci directly from a static bundle elsewhere, set EXTRA_CORS_ALLOWED_ORIGINS=<your origin> on the Floci container.",
      };
    }

    if (
      lower.includes("econnrefused") ||
      lower.includes("err_connection_refused") ||
      lower.includes("connection refused")
    ) {
      return {
        title: "Can't reach Floci",
        description: "Nothing is responding at the configured endpoint.",
        hint:
          "Is the Floci container running on :4566? Try `docker ps` or `docker compose up`. " +
          "Check the endpoint in the top bar.",
      };
    }

    if (
      code === "AccessDenied" ||
      code === "AccessDeniedException" ||
      code === "InvalidSignature" ||
      code === "SignatureDoesNotMatch"
    ) {
      return {
        title: "Access denied",
        description: msg,
        hint:
          "Floci ignores credentials by default. If you're seeing real auth errors, " +
          "FLOCI_AUTH_VALIDATE_SIGNATURES=true is set on your Floci instance.",
      };
    }

    if (code === "InvalidInstanceID.NotFound" || code === "InvalidAMIID.NotFound") {
      return {
        title: "Not found",
        description: msg,
        hint: "Floci only recognises the 6 built-in AMI IDs (ami-amazonlinux2023, ami-ubuntu2204, etc.). Unknown IDs silently default to amazonlinux2023.",
      };
    }

    if (code === "IncorrectInstanceState") {
      return {
        title: "Wrong instance state",
        description: msg,
        hint: "Start only works on stopped instances; stop only works on running ones. The UI disables buttons to avoid this, but bulk actions may partially skip.",
      };
    }

    if (code === "NoSuchBucket" || code === "NoSuchKey") {
      return {
        title: "Not found",
        description: msg,
      };
    }

    if (code === "InvalidInstanceID.NotFound" || code === "InvalidAMIID.NotFound") {
      return {
        title: "Not found",
        description: msg,
        hint: "Floci only recognises the 6 built-in AMI IDs (ami-amazonlinux2023, ami-ubuntu2204, etc.). Unknown IDs silently default to amazonlinux2023.",
      };
    }

    if (code === "IncorrectInstanceState") {
      return {
        title: "Wrong instance state",
        description: msg,
        hint: "Start only works on stopped instances; stop only works on running ones. The UI disables buttons to avoid this, but bulk actions may partially skip.",
      };
    }

    if (lower.includes("docker") || lower.includes("container")) {
      return {
        title: "Floci EC2 needs Docker",
        description: msg,
        hint: "Floci's EC2 spawns real Docker containers. Make sure the Docker daemon is running and accessible to the Floci process.",
      };
    }

    if (code === "QueueDoesNotExist" || code === "AWS.SimpleQueueService.NonExistentQueue") {
      return {
        title: "Queue doesn't exist",
        description: msg,
        hint:
          "If the queue was created with FLOCI_HOSTNAME=floci, the returned QueueUrl uses " +
          "`http://floci:4566/...` — the UI rewrites these before using them.",
      };
    }

    // --- EC2 (VPC + Security Groups) ---------------------------------------

    if (code === "InvalidVpcID.NotFound") {
      return {
        title: "VPC not found",
        description: msg,
        hint:
          "This region may not have provisioned the default VPC yet — Floci does that lazily on first regional use.",
      };
    }

    if (code === "InvalidGroup.NotFound" || code === "InvalidGroupId.NotFound") {
      return {
        title: "Security group not found",
        description: msg,
      };
    }

    if (code === "InvalidGroup.Duplicate") {
      return {
        title: "Group name already in use",
        description: msg,
        hint:
          "Security group names are unique per VPC. Pick another name, or scope to a different VPC.",
      };
    }

    if (code === "InvalidGroup.Reserved") {
      return {
        title: "Reserved group name",
        description: msg,
        hint: "Names like `default` are reserved by AWS / Floci — pick something else.",
      };
    }

    if (code === "InvalidPermission.Duplicate") {
      return {
        title: "Rule already exists",
        description: msg,
        hint:
          "AuthorizeSecurityGroupIngress / Egress is not idempotent — the matching rule is already on this group.",
      };
    }

    if (code === "InvalidPermission.Malformed") {
      return {
        title: "Rule fields don't validate",
        description: msg,
        hint:
          "Check protocol / port-range / source combinations. For ICMP, FromPort is the type and ToPort is the code.",
      };
    }

    if (code === "InvalidRouteTableID.NotFound") {
      return {
        title: "Route table not found",
        description: msg,
        hint: "The route table may have been deleted. Refresh the list to verify.",
      };
    }

    if (code === "InvalidInternetGatewayID.NotFound") {
      return {
        title: "Internet gateway not found",
        description: msg,
        hint: "The IGW may have been deleted. Refresh the list to verify.",
      };
    }

    if (code === "RouteAlreadyExists") {
      return {
        title: "Route already exists",
        description: msg,
        hint: "A route for this destination CIDR already exists in this table. Delete it first if you want to change the target.",
      };
    }

    if (code === "InvalidRoute.NotFound") {
      return {
        title: "Route not found",
        description: msg,
        hint: "The route may have already been deleted. Try refreshing the detail page.",
      };
    }

    if (code === "Resource.AlreadyAssociated") {
      return {
        title: "Subnet already associated",
        description: msg,
        hint: "This subnet is explicitly associated to another route table. The Associate dialog chains a disassociate + re-associate for you.",
      };
    }

    if (code === "DependencyViolation") {
      return {
        title: "Resource is still in use",
        description: msg,
        hint:
          "Route tables refuse to delete while subnets are still associated. IGWs refuse to delete while attached to a VPC. Detach / disassociate first.",
      };
    }

    if (code === "InvalidSubnet.Conflict") {
      return {
        title: "Subnet CIDR conflicts with an existing subnet",
        description: msg,
        hint:
          "Two subnets in the same VPC can't overlap. Pick a non-overlapping range — the UI's CIDR field validates this before submit.",
      };
    }

    if (code === "InvalidParameterValue") {
      return {
        title: "Invalid parameter",
        description: msg,
        hint:
          "For subnets this usually means the CIDR isn't inside the parent VPC, the prefix is outside /16…/28, or the AZ doesn't exist in this region.",
      };
    }

    return { title: code ?? "Unexpected error", description: msg };
  }

  return { title: "Unexpected error", description: String(err) };
}

export function toastError(err: unknown) {
  const v = mapError(err);
  toast.error(v.title, {
    description: [v.description, v.hint].filter(Boolean).join(" — "),
  });
}
