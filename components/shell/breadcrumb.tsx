"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { getService } from "@/lib/services";

interface Crumb {
  label: string;
  href?: string;
}

function deriveCrumbs(pathname: string): Crumb[] {
  const out: Crumb[] = [{ label: "Floci", href: "/" }];

  if (pathname === "/" || pathname === "") {
    out.push({ label: "Dashboard" });
    return out;
  }

  if (pathname.startsWith("/s3")) {
    out.push({ label: "S3" });
    return out;
  }
  if (pathname.startsWith("/sqs")) {
    out.push({ label: "SQS" });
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
  const crumbs = deriveCrumbs(pathname);

  return (
    <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1">
      {crumbs.map((c, i) => {
        const last = i === crumbs.length - 1;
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
            {!last && c.href ? <Link href={c.href}>{inner}</Link> : inner}
          </span>
        );
      })}
    </nav>
  );
}
