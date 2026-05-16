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

    if (code === "NoSuchBucket" || code === "NoSuchKey") {
      return {
        title: "Not found",
        description: msg,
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
