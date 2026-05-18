"use client";

import { Shield } from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

export function ApiOnlyPill({ tooltip }: { tooltip?: string }) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <span className="inline-flex items-center gap-1 rounded-[4px] border border-[color:color-mix(in_oklab,var(--warn)_25%,var(--border))] bg-[color:var(--warn-soft)] px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.04em] text-[color:color-mix(in_oklab,var(--warn)_55%,var(--text))]">
            <Shield className="size-2.5" />
            api-only
          </span>
        }
      />
      <TooltipContent side="left" className="max-w-[260px]">
        {tooltip ??
          "Floci stores this API entry but does not enforce it. Docker bridge networking handles traffic."}
      </TooltipContent>
    </Tooltip>
  );
}
