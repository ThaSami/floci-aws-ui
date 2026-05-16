import axios, { type AxiosError } from "axios";

export type ConnectionState = "connected" | "disconnected" | "checking";

export interface FlociHealth {
  state: Exclude<ConnectionState, "checking">;
  version?: string;
  services?: Record<string, unknown>;
  latencyMs?: number;
  raw?: unknown;
}

/**
 * Probe Floci's LocalStack-compat health endpoint. Floci serves
 * `/_localstack/health` for backwards compatibility; we proxy to it from
 * `/_floci/health` in dev (Next.js rewrite) and prod (bundled nginx).
 *
 * Returns `connected` for any 2xx, and tries to extract a version string
 * from a handful of plausible response shapes — LocalStack/Floci have
 * evolved this payload over time and we don't want to depend on one schema.
 */
export async function probeFloci(
  url: string,
  signal?: AbortSignal,
): Promise<FlociHealth> {
  const start = typeof performance !== "undefined" ? performance.now() : Date.now();
  try {
    const res = await axios.get(url, {
      timeout: 5000,
      signal,
      validateStatus: (s) => s >= 200 && s < 600,
    });
    const end = typeof performance !== "undefined" ? performance.now() : Date.now();
    const latencyMs = Math.max(0, Math.round(end - start));
    if (res.status >= 200 && res.status < 300) {
      return {
        state: "connected",
        version: extractVersion(res.data),
        services:
          typeof res.data === "object" && res.data !== null
            ? (res.data.services as Record<string, unknown> | undefined)
            : undefined,
        latencyMs,
        raw: res.data,
      };
    }
    return { state: "disconnected", latencyMs, raw: res.data };
  } catch (err) {
    const ax = err as AxiosError;
    return {
      state: "disconnected",
      raw: ax.message ?? String(err),
    };
  }
}

function extractVersion(data: unknown): string | undefined {
  if (typeof data !== "object" || data === null) return undefined;
  const d = data as Record<string, unknown>;
  if (typeof d.version === "string") return d.version;
  if (
    typeof d.floci === "object" &&
    d.floci !== null &&
    typeof (d.floci as Record<string, unknown>).version === "string"
  ) {
    return (d.floci as Record<string, string>).version;
  }
  return undefined;
}
