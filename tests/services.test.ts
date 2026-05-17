import { describe, expect, it } from "vitest";
import {
  SERVICE_GROUPS,
  SERVICES,
  type ServiceGroup,
} from "@/lib/services";

describe("services metadata table", () => {
  it("declares a non-empty list", () => {
    expect(SERVICES.length).toBeGreaterThan(0);
  });

  it("has unique slugs", () => {
    const slugs = SERVICES.map((s) => s.slug);
    const set = new Set(slugs);
    expect(set.size).toBe(slugs.length);
  });

  it("uses kebab-case slugs", () => {
    for (const s of SERVICES) {
      expect(s.slug, `service ${s.name}`).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
    }
  });

  it("places every service in a declared group", () => {
    const groups = new Set<ServiceGroup>(SERVICE_GROUPS);
    for (const s of SERVICES) {
      expect(groups.has(s.group), `service ${s.slug} group ${s.group}`).toBe(
        true,
      );
    }
  });

  it("has unique names within a group", () => {
    const byGroup = new Map<ServiceGroup, Set<string>>();
    for (const s of SERVICES) {
      const set = byGroup.get(s.group) ?? new Set<string>();
      expect(set.has(s.name), `duplicate ${s.name} in ${s.group}`).toBe(false);
      set.add(s.name);
      byGroup.set(s.group, set);
    }
  });

  it("ships a non-empty description and CLI example for every entry", () => {
    for (const s of SERVICES) {
      expect(s.description.length, `${s.slug} description`).toBeGreaterThan(0);
      expect(s.cliExample.length, `${s.slug} cliExample`).toBeGreaterThan(0);
    }
  });

  it("CLI examples shape themselves as aws --endpoint-url commands", () => {
    for (const s of SERVICES) {
      expect(s.cliExample, `${s.slug}`).toMatch(/^aws --endpoint-url /);
    }
  });

  it("includes the two MVP-active services and marks them active", () => {
    const active = SERVICES.filter((s) => s.active).map((s) => s.slug);
    expect(active).toContain("s3");
    expect(active).toContain("sqs");
  });
});
