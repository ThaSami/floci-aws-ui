/**
 * Swap the host portion of a URL with the user's configured public endpoint.
 *
 * Floci embeds `FLOCI_BASE_URL` / `FLOCI_HOSTNAME` into returned fields like
 * SQS `QueueUrl` and presigned URLs. In multi-container Compose with
 * `FLOCI_HOSTNAME=floci`, those URLs say `http://floci:4566/...` — the browser
 * running on the host can't resolve `floci`. We rewrite the host to whatever
 * endpoint the user has configured (typically `http://localhost:4566`).
 *
 * Path, query, hash, auth are preserved. Non-URL or relative inputs pass
 * through unchanged.
 */
export function rewriteFlociUrl(url: string, publicEndpoint: string): string {
  if (!url) return url;
  try {
    const u = new URL(url);
    const target = new URL(publicEndpoint);
    u.protocol = target.protocol;
    // Setting `host` keeps the existing port when the input has no explicit
    // one — use the three-piece form so a port-less public endpoint actually
    // drops the original :4566.
    u.hostname = target.hostname;
    u.port = target.port;
    return u.toString();
  } catch {
    return url;
  }
}

/**
 * Heuristic: does this URL look like it came from Floci (i.e. would benefit
 * from rewriting)? True for `http(s)://*:4566/*` and for hostnames that match
 * common Docker-internal patterns (`floci`, `localstack`, single-label hosts).
 */
export function looksLikeFlociUrl(url: string): boolean {
  try {
    const u = new URL(url);
    if (u.port === "4566") return true;
    const host = u.hostname;
    if (host === "floci" || host === "localstack") return true;
    // single-label hostname (no dots), not localhost or IP
    if (!host.includes(".") && host !== "localhost" && !/^\d/.test(host)) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}
