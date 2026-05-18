/**
 * Pure CIDR helpers for the subnet-create validation flow.
 *
 * IPv4 only — parses dotted-quad addresses into 32-bit ranges so we can
 * check "is this subnet within the parent VPC?" and "does it overlap any
 * existing subnet?" without pulling a CIDR library in. IPv6 validation
 * falls back to a basic format check; full IPv6 overlap math isn't worth
 * the bytes for an API-only emulator.
 */

export interface Ipv4Range {
  /** Inclusive start of the address range, as a 32-bit unsigned integer. */
  start: number;
  /** Inclusive end of the address range, as a 32-bit unsigned integer. */
  end: number;
  /** Prefix length (0–32). */
  prefix: number;
}

const IPV4_CIDR_RE = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})\/(\d{1,2})$/;

export function isIpv4Cidr(s: string): boolean {
  return IPV4_CIDR_RE.test(s);
}

export function parseIpv4Cidr(s: string): Ipv4Range | null {
  const m = IPV4_CIDR_RE.exec(s);
  if (!m) return null;
  const o = [Number(m[1]), Number(m[2]), Number(m[3]), Number(m[4])];
  const prefix = Number(m[5]);
  if (prefix < 0 || prefix > 32) return null;
  for (const x of o) if (x < 0 || x > 255) return null;
  // Pack into a uint32. >>> 0 normalises sign so subsequent comparisons stay
  // unsigned even though JS numbers are 64-bit floats.
  const ip = (((o[0] << 24) | (o[1] << 16) | (o[2] << 8) | o[3]) >>> 0);
  const mask = prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0;
  const start = (ip & mask) >>> 0;
  const end = (start | (~mask >>> 0)) >>> 0;
  return { start, end, prefix };
}

export function cidrContains(parent: string, child: string): boolean {
  const p = parseIpv4Cidr(parent);
  const c = parseIpv4Cidr(child);
  if (!p || !c) return false;
  return c.start >= p.start && c.end <= p.end && c.prefix >= p.prefix;
}

export function cidrsOverlap(a: string, b: string): boolean {
  const ra = parseIpv4Cidr(a);
  const rb = parseIpv4Cidr(b);
  if (!ra || !rb) return false;
  return !(ra.end < rb.start || rb.end < ra.start);
}

export type SubnetCidrError =
  | "invalid-format"
  | "prefix-too-small"
  | "prefix-too-large"
  | "outside-vpc"
  | "overlaps-existing";

/**
 * Validate a candidate subnet CIDR against its parent VPC CIDR and any existing
 * subnets. Returns null on success; one of `SubnetCidrError` otherwise.
 *
 * AWS requires subnet prefixes in /16…/28 for IPv4. Floci is forgiving, but
 * matching AWS keeps IaC parity honest.
 */
export function validateSubnetCidr(
  candidate: string,
  parentVpcCidr: string,
  existingSubnetCidrs: string[],
): SubnetCidrError | null {
  const r = parseIpv4Cidr(candidate);
  if (!r) return "invalid-format";
  if (r.prefix < 16) return "prefix-too-small";
  if (r.prefix > 28) return "prefix-too-large";
  if (!cidrContains(parentVpcCidr, candidate)) return "outside-vpc";
  for (const existing of existingSubnetCidrs) {
    if (cidrsOverlap(candidate, existing)) return "overlaps-existing";
  }
  return null;
}
