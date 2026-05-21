"use client";

import Link from "next/link";
import { Trash2, Waypoints } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ApiOnlyPill } from "@/components/common/api-only-pill";
import type { RtRoute } from "@/lib/hooks/use-route-table-detail";
import { cn } from "@/lib/utils";

const TARGET_KIND_LABELS: Record<string, string> = {
  local: "Local",
  igw: "Internet Gateway",
  instance: "Instance",
  eni: "Network Interface",
  nat: "NAT Gateway",
  pcx: "VPC Peering",
  vgw: "Virtual Private Gateway",
  eigw: "Egress-only IGW",
  tgw: "Transit Gateway",
  unknown: "Gateway",
};

const TARGET_KIND_COLORS: Record<string, string> = {
  local: "border-[color:var(--border-soft)] bg-[color:var(--surface-3)] text-[color:var(--text-muted)]",
  igw: "border-[color:var(--ok-soft-border)] bg-[color:var(--ok-soft)] text-[color:color-mix(in_oklab,var(--ok)_55%,var(--text))]",
  instance: "border-[color:var(--accent-soft-border)] bg-[color:var(--accent-soft)] text-[color:var(--accent-text)]",
  eni: "border-[color:var(--info-soft-border)] bg-[color:var(--info-soft)] text-[color:color-mix(in_oklab,var(--info)_55%,var(--text))]",
  nat: "border-[color:var(--warn-soft-border)] bg-[color:var(--warn-soft)] text-[color:color-mix(in_oklab,var(--warn)_55%,var(--text))]",
  pcx: "border-[color:var(--border)] bg-[color:var(--surface-2)] text-[color:var(--text-1)]",
  vgw: "border-[color:var(--border)] bg-[color:var(--surface-2)] text-[color:var(--text-1)]",
  eigw: "border-[color:var(--border)] bg-[color:var(--surface-2)] text-[color:var(--text-1)]",
  tgw: "border-[color:var(--border)] bg-[color:var(--surface-2)] text-[color:var(--text-1)]",
  unknown: "border-[color:var(--border-soft)] bg-[color:var(--surface-3)] text-[color:var(--text-muted)]",
};

export function RoutesTable({
  routes,
  onDeleteRoute,
}: {
  routes: RtRoute[];
  onDeleteRoute?: (route: RtRoute) => void;
}) {
  return (
    <div className="overflow-hidden rounded-[12px] border border-[color:var(--border-soft)] bg-[color:var(--surface)] shadow-[var(--shadow-1)]">
      <table className="w-full border-collapse text-[13px]">
        <thead>
          <tr>
            <th className="border-b border-[color:var(--border-soft)] bg-[color:var(--surface-2)] px-[var(--row-pad-x)] py-2.5 text-left text-[11px] font-medium uppercase tracking-[0.04em] text-[color:var(--text-muted)]">
              Destination
            </th>
            <th className="border-b border-[color:var(--border-soft)] bg-[color:var(--surface-2)] px-[var(--row-pad-x)] py-2.5 text-left text-[11px] font-medium uppercase tracking-[0.04em] text-[color:var(--text-muted)]">
              Target
            </th>
            <th className="border-b border-[color:var(--border-soft)] bg-[color:var(--surface-2)] px-[var(--row-pad-x)] py-2.5 text-left text-[11px] font-medium uppercase tracking-[0.04em] text-[color:var(--text-muted)]">
              State
            </th>
            <th className="border-b border-[color:var(--border-soft)] bg-[color:var(--surface-2)] px-[var(--row-pad-x)] py-2.5 text-left text-[11px] font-medium uppercase tracking-[0.04em] text-[color:var(--text-muted)]">
              Origin
            </th>
            <th className="border-b border-[color:var(--border-soft)] bg-[color:var(--surface-2)]" />
          </tr>
        </thead>
        <tbody>
          {routes.map((route, i) => (
            <tr
              key={`${route.destinationCidr}-${route.targetId}-${i}`}
              className="group/row border-b border-[color:var(--border-soft)] last:border-b-0 hover:bg-[color:var(--surface-2)]"
              style={{ height: "var(--row-h)" }}
            >
              <td className="px-[var(--row-pad-x)] font-mono text-[12.5px] text-[color:var(--text-1)]">
                {route.destinationCidr || route.destinationIpv6Cidr}
              </td>
              <td className="px-[var(--row-pad-x)]">
                <div className="flex items-center gap-2">
                  <span
                    className={cn(
                      "inline-flex items-center gap-1 rounded-[4px] border px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.04em]",
                      TARGET_KIND_COLORS[route.targetKind] ?? TARGET_KIND_COLORS.unknown,
                    )}
                  >
                    <Waypoints className="size-2.5" />
                    {TARGET_KIND_LABELS[route.targetKind] ?? route.targetKind}
                  </span>
                  {route.targetId !== "local" && (
                    <TargetLink kind={route.targetKind} id={route.targetId} />
                  )}
                </div>
              </td>
              <td className="px-[var(--row-pad-x)] text-[13px] text-[color:var(--text-muted)]">
                {route.state}
              </td>
              <td className="px-[var(--row-pad-x)] text-[13px] text-[color:var(--text-muted)]">
                {route.origin === "CreateRouteTable" ? "Default" : "Explicit"}
              </td>
              <td className="px-2.5 text-right">
                <div className="flex items-center justify-end gap-1.5">
                  <ApiOnlyPill tooltip="Floci stores route entries but does not enforce them. Docker bridge networking ignores route tables." />
                  {onDeleteRoute && route.origin !== "CreateRouteTable" && (
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => onDeleteRoute(route)}
                      className="text-[color:var(--err)] opacity-0 transition-opacity group-hover/row:opacity-100"
                      aria-label="Delete route"
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  )}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function TargetLink({ kind, id }: { kind: string; id: string }) {
  if (kind === "igw") {
    return (
      <Link
        href={`/internet-gateways?igw=${encodeURIComponent(id)}`}
        className="font-mono text-[12px] text-[color:var(--accent-text)] hover:underline"
      >
        {id}
      </Link>
    );
  }
  if (kind === "instance") {
    return (
      <Link
        href={`/ec2?instance=${encodeURIComponent(id)}`}
        className="font-mono text-[12px] text-[color:var(--text-muted)] hover:text-[color:var(--accent-text)] hover:underline"
      >
        {id}
      </Link>
    );
  }
  if (kind === "eni") {
    return (
      <span className="font-mono text-[12px] text-[color:var(--text-muted)]">{id}</span>
    );
  }
  return (
    <span className="font-mono text-[12px] text-[color:var(--text-muted)]">{id}</span>
  );
}
