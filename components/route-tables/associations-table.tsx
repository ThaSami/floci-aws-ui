"use client";

import Link from "next/link";
import { Cable } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { RtAssociation } from "@/lib/hooks/use-route-table-detail";

export function AssociationsTable({
  associations,
  onDisassociate,
}: {
  associations: RtAssociation[];
  onDisassociate?: (assoc: RtAssociation) => void;
}) {
  return (
    <div className="overflow-hidden rounded-[12px] border border-[color:var(--border-soft)] bg-[color:var(--surface)] shadow-[var(--shadow-1)]">
      <table className="w-full border-collapse text-[13px]">
        <thead>
          <tr>
            <th className="border-b border-[color:var(--border-soft)] bg-[color:var(--surface-2)] px-[var(--row-pad-x)] py-2.5 text-left text-[11px] font-medium uppercase tracking-[0.04em] text-[color:var(--text-muted)]">
              Subnet
            </th>
            <th className="border-b border-[color:var(--border-soft)] bg-[color:var(--surface-2)] px-[var(--row-pad-x)] py-2.5 text-left text-[11px] font-medium uppercase tracking-[0.04em] text-[color:var(--text-muted)]">
              Type
            </th>
            <th className="border-b border-[color:var(--border-soft)] bg-[color:var(--surface-2)]" />
          </tr>
        </thead>
        <tbody>
          {associations.map((a) => (
            <tr
              key={a.id}
              className="group/row border-b border-[color:var(--border-soft)] last:border-b-0 hover:bg-[color:var(--surface-2)]"
              style={{ height: "var(--row-h)" }}
            >
              <td className="px-[var(--row-pad-x)]">
                {a.subnetId ? (
                  <span className="font-mono text-[12.5px] text-[color:var(--text-muted)]">
                    {a.subnetId}
                  </span>
                ) : (
                  <span className="text-[color:var(--text-faint)]">—</span>
                )}
              </td>
              <td className="px-[var(--row-pad-x)] text-[13px] text-[color:var(--text-muted)]">
                {a.isMain ? "Main" : "Explicit"}
              </td>
              <td className="px-2.5 text-right">
                {onDisassociate && !a.isMain && (
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => onDisassociate(a)}
                    className="text-[color:var(--warn)] opacity-0 transition-opacity group-hover/row:opacity-100"
                    aria-label="Disassociate subnet"
                  >
                    <Cable className="size-3.5" />
                  </Button>
                )}
              </td>
            </tr>
          ))}
          {associations.length === 0 && (
            <tr style={{ height: "var(--row-h)" }}>
              <td colSpan={3} className="px-[var(--row-pad-x)] text-center text-[color:var(--text-muted)]">
                No explicit subnet associations (subnets use the Main route table)
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
