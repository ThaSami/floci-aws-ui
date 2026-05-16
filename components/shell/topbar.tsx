"use client";

import { useState } from "react";
import { Command, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { ConnectionStatus } from "@/components/shell/connection-status";
import { ThemeToggle } from "@/components/shell/theme-toggle";
import { CommandPalette } from "@/components/shell/command-palette";

const REGIONS = [
  "us-east-1",
  "us-east-2",
  "us-west-1",
  "us-west-2",
  "eu-west-1",
  "eu-central-1",
  "ap-southeast-1",
  "ap-northeast-1",
] as const;

export function TopBar() {
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [region, setRegion] = useState("us-east-1");

  return (
    <>
      <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center gap-2 border-b bg-background/80 px-3 backdrop-blur-md">
        <SidebarTrigger className="-ml-1" />
        <Separator orientation="vertical" className="mr-1 data-[orientation=vertical]:h-4" />

        <button
          type="button"
          onClick={() => setPaletteOpen(true)}
          className="group flex h-8 w-72 max-w-full items-center gap-2 rounded-md border border-input bg-background px-2.5 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          aria-label="Open command palette"
        >
          <Search className="size-3.5" />
          <span className="flex-1 text-left">Search services, resources…</span>
          <kbd className="flex h-5 items-center gap-0.5 rounded border bg-muted px-1.5 text-[10px] font-mono font-medium text-muted-foreground">
            <Command className="size-2.5" />K
          </kbd>
        </button>

        <div className="ml-auto flex items-center gap-1">
          <ConnectionStatus state="checking" />

          <Separator orientation="vertical" className="mx-1 data-[orientation=vertical]:h-4" />

          <select
            value={region}
            onChange={(e) => setRegion(e.target.value)}
            className="h-7 rounded-md border border-input bg-background px-2 text-xs font-mono text-foreground hover:bg-muted focus:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
            aria-label="AWS region"
          >
            {REGIONS.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>

          <ThemeToggle />
        </div>
      </header>

      <CommandPalette open={paletteOpen} onOpenChange={setPaletteOpen} />
    </>
  );
}
