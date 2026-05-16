"use client";

import { useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { useEndpoint } from "@/components/endpoint-provider";
import { useConnectionStatus } from "@/lib/hooks/use-connection-status";
import { DEFAULT_ENDPOINT } from "@/lib/floci/config";
import { cn } from "@/lib/utils";

function isValidUrl(value: string): boolean {
  try {
    const u = new URL(value);
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
}

export function ConnectionStatus() {
  const { displayEndpoint, setDisplayEndpoint } = useEndpoint();
  const { state, version, refetch } = useConnectionStatus();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(displayEndpoint);

  useEffect(() => {
    setDraft(displayEndpoint);
  }, [displayEndpoint]);

  const statusLabel =
    state === "connected"
      ? `Connected${version ? ` · Floci ${version}` : ""}`
      : state === "disconnected"
        ? "Can't reach Floci"
        : "Checking connection…";

  const save = () => {
    if (!isValidUrl(draft)) return;
    setDisplayEndpoint(draft);
    setOpen(false);
    refetch();
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        type="button"
        aria-label={statusLabel}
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
        <span className="font-mono text-[11px]">{displayEndpoint}</span>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 p-3">
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold">Floci endpoint</h3>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {statusLabel}
              </p>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              onClick={refetch}
              aria-label="Re-check connection"
            >
              <RefreshCw className={state === "checking" ? "animate-spin" : ""} />
            </Button>
          </div>
          <Input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") save();
              if (e.key === "Escape") setOpen(false);
            }}
            placeholder={DEFAULT_ENDPOINT}
            className="font-mono text-xs"
          />
          <p className="text-[11px] leading-relaxed text-muted-foreground">
            Shown in copy-paste SDK snippets and used to rewrite Docker-internal
            hostnames in returned URLs. The browser always talks to Floci through
            the same-origin proxy at <code className="font-mono">/_floci/aws</code>.
          </p>
          <div className="flex items-center justify-end gap-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                setDraft(DEFAULT_ENDPOINT);
              }}
            >
              Reset
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={save}
              disabled={!isValidUrl(draft) || draft === displayEndpoint}
            >
              Save
            </Button>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}
