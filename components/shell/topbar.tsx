"use client";

import { Suspense, useState } from "react";
import { ChevronDown, Globe, Search, Settings } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { ConnectionStatus } from "@/components/shell/connection-status";
import { CommandPalette } from "@/components/shell/command-palette";
import { HeaderBreadcrumb } from "@/components/shell/breadcrumb";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useEndpoint } from "@/components/endpoint-provider";
import { REGIONS } from "@/lib/floci/config";

export function TopBar() {
  const [paletteOpen, setPaletteOpen] = useState(false);
  const { region, setRegion } = useEndpoint();

  return (
    <>
      <header
        className="sticky top-0 z-30 flex shrink-0 items-center gap-2 border-b border-[color:var(--border-soft)] bg-[color:color-mix(in_oklab,var(--bg)_60%,var(--surface))] px-3 backdrop-blur-md sm:px-4"
        style={{ height: "var(--topbar-h)" }}
      >
        <SidebarTrigger className="-ml-1 size-7 text-[color:var(--text-muted)] hover:bg-[color:var(--surface-2)] hover:text-[color:var(--text-1)]" />
        <div className="hidden h-4 w-px bg-[color:var(--border-soft)] sm:block" />
        <div className="min-w-0 flex-1">
          {/* HeaderBreadcrumb uses useSearchParams() — needs a Suspense boundary so
              static prerender of every route doesn't bail out. */}
          <Suspense fallback={null}>
            <HeaderBreadcrumb />
          </Suspense>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {/* Search trigger — pill that opens ⌘K palette. */}
          <button
            type="button"
            onClick={() => setPaletteOpen(true)}
            className="hidden h-[30px] min-w-[240px] items-center gap-2 rounded-[8px] border border-[color:var(--border)] bg-[color:var(--surface)] px-2.5 text-[12.5px] text-[color:var(--text-muted)] transition-colors hover:border-[color:var(--border-strong)] hover:bg-[color:var(--surface-2)] md:inline-flex"
            aria-label="Open command palette"
          >
            <Search className="size-3.5" />
            <span className="flex-1 text-left">Search resources, actions…</span>
            <span className="flex items-center gap-0.5">
              <kbd className="fci-kbd">⌘</kbd>
              <kbd className="fci-kbd">K</kbd>
            </span>
          </button>
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={() => setPaletteOpen(true)}
            aria-label="Open command palette"
            className="md:hidden"
          >
            <Search className="size-3.5" />
          </Button>

          <ConnectionStatus />

          <DropdownMenu>
            <Tooltip>
              <TooltipTrigger
                render={
                  <DropdownMenuTrigger
                    aria-label="AWS region"
                    className="hidden sm:inline-flex h-[30px] items-center gap-1.5 rounded-[8px] border border-[color:var(--border)] bg-[color:var(--surface)] px-2 text-[12.5px] font-medium text-[color:var(--text)] transition-colors hover:border-[color:var(--border-strong)] hover:bg-[color:var(--surface-2)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--accent)] focus-visible:ring-offset-1 focus-visible:ring-offset-[color:var(--bg)]"
                  >
                    <Globe className="size-3.5 text-[color:var(--text-muted)]" />
                    <span className="font-mono text-[11.5px] text-[color:var(--text-muted)]">
                      {region}
                    </span>
                    <ChevronDown className="size-2.5 text-[color:var(--text-muted)]" />
                  </DropdownMenuTrigger>
                }
              />
              <TooltipContent side="bottom">
                Floci serves every region from a single endpoint.
              </TooltipContent>
            </Tooltip>
            <DropdownMenuContent
              align="end"
              sideOffset={6}
              className="max-h-[320px] min-w-[200px] overflow-y-auto border border-[color:var(--border-soft)] bg-[color:var(--elevated)] p-1 text-[color:var(--text)] shadow-[var(--shadow-2)]"
            >
              <DropdownMenuLabel className="px-2 pt-1.5 pb-1 text-[10.5px] font-semibold uppercase tracking-[0.06em] text-[color:var(--text-faint)]">
                AWS region
              </DropdownMenuLabel>
              <DropdownMenuRadioGroup
                value={region}
                onValueChange={setRegion}
              >
                {REGIONS.map((r) => (
                  <DropdownMenuRadioItem
                    key={r}
                    value={r}
                    className="cursor-pointer rounded-[6px] px-2 py-1.5 font-mono text-[12px] text-[color:var(--text-1)] focus:bg-[color:var(--surface-2)] focus:text-[color:var(--text)] data-[checked]:text-[color:var(--text)]"
                  >
                    {r}
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
            </DropdownMenuContent>
          </DropdownMenu>

          <Button variant="ghost" size="icon-sm" aria-label="Settings">
            <Settings className="size-4" />
          </Button>
        </div>
      </header>

      <CommandPalette open={paletteOpen} onOpenChange={setPaletteOpen} />
    </>
  );
}
