"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { getService } from "@/lib/services";

interface Crumb {
  label: string;
  href?: string;
}

function deriveCrumbs(pathname: string, params: URLSearchParams): Crumb[] {
  const out: Crumb[] = [{ label: "Floci", href: "/" }];

  if (pathname === "/" || pathname === "") {
    out.push({ label: "Dashboard" });
    return out;
  }

  if (pathname.startsWith("/s3")) {
    const bucket = params.get("bucket") ?? "";
    const prefix = params.get("prefix") ?? "";
    if (!bucket) {
      out.push({ label: "S3" });
      return out;
    }
    out.push({ label: "S3", href: "/s3" });
    out.push({
      label: bucket,
      href: prefix ? `/s3?bucket=${encodeURIComponent(bucket)}` : undefined,
    });
    if (prefix) {
      const parts = prefix.replace(/\/+$/, "").split("/").filter(Boolean);
      parts.forEach((p, i) => {
        const isLast = i === parts.length - 1;
        const sub = parts.slice(0, i + 1).join("/") + "/";
        out.push({
          label: p,
          href: isLast
            ? undefined
            : `/s3?bucket=${encodeURIComponent(bucket)}&prefix=${encodeURIComponent(sub)}`,
        });
      });
    }
    return out;
  }

  if (pathname.startsWith("/sqs")) {
    out.push({ label: "SQS" });
    return out;
  }
  if (pathname.startsWith("/vpc")) {
    const vpcId = params.get("vpc") ?? "";
    if (!vpcId) {
      out.push({ label: "VPC" });
      return out;
    }
    out.push({ label: "VPC", href: "/vpc" });
    out.push({ label: vpcId });
    return out;
  }
  if (pathname.startsWith("/security-groups")) {
    const sgId = params.get("sg") ?? "";
    if (!sgId) {
      out.push({ label: "Security Groups" });
      return out;
    }
    out.push({ label: "Security Groups", href: "/security-groups" });
    out.push({ label: sgId });
    return out;
  }
  if (pathname.startsWith("/route-tables")) {
    const rtId = params.get("rt") ?? "";
    if (!rtId) {
      out.push({ label: "Route Tables" });
      return out;
    }
    out.push({ label: "Route Tables", href: "/route-tables" });
    out.push({ label: rtId });
    return out;
  }
  if (pathname.startsWith("/internet-gateways")) {
    const igwId = params.get("igw") ?? "";
    if (!igwId) {
      out.push({ label: "Internet Gateways" });
      return out;
    }
    out.push({ label: "Internet Gateways", href: "/internet-gateways" });
    out.push({ label: igwId });
    return out;
  }
  if (pathname.startsWith("/services/")) {
    const slug = pathname.split("/")[2];
    const svc = slug ? getService(slug) : undefined;
    if (svc) {
      out.push({ label: svc.group });
      out.push({ label: svc.name });
    } else {
      out.push({ label: slug ?? "Service" });
    }
    return out;
  }

  return out;
}

export function HeaderBreadcrumb() {
  const pathname = usePathname();
  const params = useSearchParams();
  const crumbs = deriveCrumbs(pathname, params);

  return (
    <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1">
      {crumbs.map((c, i) => {
        const last = i === crumbs.length - 1;
        const interactive = !last && !!c.href;
        const inner = (
          <span
            className={
              last
                ? "rounded-[5px] px-1.5 py-0.5 text-[13px] font-semibold text-[color:var(--text)]"
                : "rounded-[5px] px-1.5 py-0.5 text-[13px] text-[color:var(--text-muted)] transition-colors hover:bg-[color:var(--surface-2)] hover:text-[color:var(--text-1)]"
            }
          >
            {c.label}
          </span>
        );
        return (
          <span key={i} className="flex items-center gap-1 min-w-0">
            {i > 0 && (
              <ChevronRight
                className="size-3 shrink-0 text-[color:var(--text-faint)] opacity-70"
                aria-hidden
              />
            )}
            {interactive ? <Link href={c.href!}>{inner}</Link> : inner}
          </span>
        );
      })}
    </nav>
  );
}
