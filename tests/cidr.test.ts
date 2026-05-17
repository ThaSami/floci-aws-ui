import { describe, expect, it } from "vitest";
import {
  cidrContains,
  cidrsOverlap,
  isIpv4Cidr,
  parseIpv4Cidr,
  validateSubnetCidr,
} from "@/lib/floci/cidr";

describe("isIpv4Cidr", () => {
  it("accepts well-formed CIDRs", () => {
    expect(isIpv4Cidr("10.0.0.0/16")).toBe(true);
    expect(isIpv4Cidr("172.31.0.0/20")).toBe(true);
    expect(isIpv4Cidr("0.0.0.0/0")).toBe(true);
    expect(isIpv4Cidr("255.255.255.255/32")).toBe(true);
  });

  it("rejects junk", () => {
    expect(isIpv4Cidr("10.0.0.0")).toBe(false);
    expect(isIpv4Cidr("10.0.0/16")).toBe(false);
    expect(isIpv4Cidr("10.0.0.0/")).toBe(false);
    expect(isIpv4Cidr("foo")).toBe(false);
    expect(isIpv4Cidr("2001:db8::/32")).toBe(false);
  });
});

describe("parseIpv4Cidr", () => {
  it("computes start / end for /16", () => {
    const r = parseIpv4Cidr("10.0.0.0/16")!;
    // 10.0.0.0 → 10.0.255.255
    expect(r.start).toBe(((10 << 24) >>> 0));
    expect(r.end).toBe(((10 << 24) | (0 << 16) | (255 << 8) | 255) >>> 0);
    expect(r.prefix).toBe(16);
  });

  it("normalises an off-aligned start (10.5.6.7/16 → 10.5.0.0/16)", () => {
    // We don't enforce alignment, but bitmask-applied start should snap to
    // the network address.
    const r = parseIpv4Cidr("10.5.6.7/16")!;
    const aligned = parseIpv4Cidr("10.5.0.0/16")!;
    expect(r.start).toBe(aligned.start);
    expect(r.end).toBe(aligned.end);
  });

  it("rejects out-of-range octets and prefixes", () => {
    expect(parseIpv4Cidr("999.0.0.0/16")).toBeNull();
    expect(parseIpv4Cidr("10.0.0.0/33")).toBeNull();
  });
});

describe("cidrContains", () => {
  it("nested /24 inside /16", () => {
    expect(cidrContains("10.0.0.0/16", "10.0.1.0/24")).toBe(true);
    expect(cidrContains("10.0.0.0/16", "10.0.255.0/24")).toBe(true);
  });

  it("rejects subnet outside parent", () => {
    expect(cidrContains("10.0.0.0/16", "10.1.0.0/24")).toBe(false);
    expect(cidrContains("10.0.0.0/16", "172.31.0.0/24")).toBe(false);
  });

  it("rejects child with smaller-or-equal prefix (would be larger range)", () => {
    expect(cidrContains("10.0.0.0/24", "10.0.0.0/16")).toBe(false);
  });
});

describe("cidrsOverlap", () => {
  it("two disjoint /24s do not overlap", () => {
    expect(cidrsOverlap("10.0.1.0/24", "10.0.2.0/24")).toBe(false);
  });

  it("a /24 inside the same /16 overlaps with the /16", () => {
    expect(cidrsOverlap("10.0.0.0/16", "10.0.5.0/24")).toBe(true);
  });

  it("identical CIDRs overlap", () => {
    expect(cidrsOverlap("10.0.0.0/16", "10.0.0.0/16")).toBe(true);
  });
});

describe("validateSubnetCidr", () => {
  const parent = "10.0.0.0/16";

  it("accepts a fresh /24 inside the VPC", () => {
    expect(validateSubnetCidr("10.0.1.0/24", parent, [])).toBeNull();
  });

  it("rejects malformed", () => {
    expect(validateSubnetCidr("not-a-cidr", parent, [])).toBe("invalid-format");
  });

  it("rejects prefixes outside AWS's /16…/28 range", () => {
    expect(validateSubnetCidr("10.0.0.0/15", parent, [])).toBe("prefix-too-small");
    expect(validateSubnetCidr("10.0.0.0/29", parent, [])).toBe("prefix-too-large");
  });

  it("rejects subnets outside the parent VPC", () => {
    expect(validateSubnetCidr("172.31.0.0/24", parent, [])).toBe("outside-vpc");
  });

  it("rejects subnets overlapping an existing one", () => {
    expect(
      validateSubnetCidr("10.0.0.0/20", parent, ["10.0.0.0/24"]),
    ).toBe("overlaps-existing");
  });

  it("accepts an adjacent non-overlapping /24", () => {
    expect(
      validateSubnetCidr("10.0.2.0/24", parent, ["10.0.0.0/24", "10.0.1.0/24"]),
    ).toBeNull();
  });
});
