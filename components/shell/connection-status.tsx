"use client";

import { cn } from "@/lib/utils";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

type ConnectionState = "connected" | "disconnected" | "checking";

export function ConnectionStatus({
  state = "checking",
  endpoint,
  version,
}: {
  state?: ConnectionState;
  endpoint?: string;
  version?: string;
}) {
  const label =
    state === "connected"
      ? `Connected${version ? ` · Floci ${version}` : ""}`
      : state === "disconnected"
        ? "Can't reach Floci"
        : "Checking connection…";

  return (
    <Tooltip>
      <TooltipTrigger
        type="button"
        aria-label={label}
        className="group flex items-center gap-2 rounded-md px-2 py-1 text-xs text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
      >
        <span className="relative flex size-2">
          {state === "checking" && (
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-warning opacity-60" />
          )}
          <span
            className={cn(
              "relative inline-flex size-2 rounded-full",
              state === "connected" && "bg-success",
              state === "disconnected" && "bg-destructive",
              state === "checking" && "bg-warning",
            )}
          />
        </span>
        <span className="font-mono text-[11px]">
          {endpoint ?? "http://localhost:4566"}
        </span>
      </TooltipTrigger>
      <TooltipContent side="bottom">{label}</TooltipContent>
    </Tooltip>
  );
}
