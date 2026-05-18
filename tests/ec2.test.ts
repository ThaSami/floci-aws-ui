import { describe, expect, it } from "vitest";
import {
  AMI_CATALOG,
  AMI_BY_ID,
  amiLabel,
  stateToStatusToken,
  isValidInstanceId,
  EC2_INSTANCE_TYPES,
} from "@/lib/ec2/catalog";

describe("AMI catalog", () => {
  it("has 6 entries", () => {
    expect(AMI_CATALOG.length).toBe(6);
  });

  it("maps every ID to a label", () => {
    for (const entry of AMI_CATALOG) {
      expect(amiLabel(entry.id)).toBe(entry.label);
      expect(AMI_BY_ID.get(entry.id)).toBeDefined();
    }
  });

  it("returns the raw ID for unknown AMIs", () => {
    expect(amiLabel("ami-unknown")).toBe("ami-unknown");
  });
});

describe("stateToStatusToken", () => {
  it("maps pending to warn", () => {
    expect(stateToStatusToken("pending")).toBe("warn");
  });
  it("maps running to ok", () => {
    expect(stateToStatusToken("running")).toBe("ok");
  });
  it("maps stopping and stopped to err", () => {
    expect(stateToStatusToken("stopping")).toBe("err");
    expect(stateToStatusToken("stopped")).toBe("err");
  });
  it("maps terminated and shutting-down to faint", () => {
    expect(stateToStatusToken("terminated")).toBe("faint");
    expect(stateToStatusToken("shutting-down")).toBe("faint");
  });
  it("defaults unknown states to warn", () => {
    expect(stateToStatusToken("unknown")).toBe("warn");
    expect(stateToStatusToken(undefined)).toBe("warn");
  });
});

describe("isValidInstanceId", () => {
  it("accepts i-xxxxxxxxxxxxxxxxx", () => {
    expect(isValidInstanceId("i-1234567890abcdef0")).toBe(true);
    expect(isValidInstanceId("i-0")).toBe(true);
  });
  it("rejects invalid patterns", () => {
    expect(isValidInstanceId("i-")).toBe(false);
    expect(isValidInstanceId("i-12345678g")).toBe(false);
    expect(isValidInstanceId("i-1234567890abcdefgh")).toBe(false); // 17 hex chars max
    expect(isValidInstanceId("x-12345678")).toBe(false);
  });
});

describe("EC2_INSTANCE_TYPES", () => {
  it("is non-empty", () => {
    expect(EC2_INSTANCE_TYPES.length).toBeGreaterThan(0);
  });
  it("contains t2.micro", () => {
    expect(EC2_INSTANCE_TYPES).toContain("t2.micro");
  });
});
