"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { Moon, Sun } from "lucide-react";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";
import { SERVICES, SERVICE_GROUPS } from "@/lib/services";
import { ServiceIcon } from "@/components/shell/service-icon";

export function CommandPalette({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const router = useRouter();
  const { setTheme, resolvedTheme } = useTheme();

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        onOpenChange(!open);
      }
    };
    document.addEventListener("keydown", down);
    return () => document.removeEventListener("keydown", down);
  }, [open, onOpenChange]);

  const go = (href: string) => {
    onOpenChange(false);
    router.push(href);
  };

  return (
    <CommandDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Command palette"
      description="Jump to a service or run an action."
    >
      <CommandInput placeholder="Jump to a service, search, or run an action…" />
      <CommandList>
        <CommandEmpty>No results.</CommandEmpty>
        {SERVICE_GROUPS.map((group) => {
          const items = SERVICES.filter((s) => s.group === group);
          if (items.length === 0) return null;
          return (
            <CommandGroup key={group} heading={group}>
              {items.map((s) => (
                <CommandItem
                  key={s.slug}
                  value={`${s.name} ${s.slug}`}
                  onSelect={() =>
                    go(
                      s.slug === "s3"
                        ? "/s3"
                        : s.slug === "sqs"
                          ? "/sqs"
                          : `/services/${s.slug}`,
                    )
                  }
                >
                  <ServiceIcon slug={s.slug} className="size-4" />
                  <span>{s.name}</span>
                  {!s.active && (
                    <span className="ml-auto text-[10px] font-mono uppercase tracking-wide text-muted-foreground">
                      soon
                    </span>
                  )}
                </CommandItem>
              ))}
            </CommandGroup>
          );
        })}
        <CommandSeparator />
        <CommandGroup heading="Actions">
          <CommandItem
            value="toggle theme"
            onSelect={() => {
              setTheme(resolvedTheme === "dark" ? "light" : "dark");
              onOpenChange(false);
            }}
          >
            {resolvedTheme === "dark" ? (
              <Sun className="size-4" />
            ) : (
              <Moon className="size-4" />
            )}
            <span>
              Switch to {resolvedTheme === "dark" ? "light" : "dark"} mode
            </span>
          </CommandItem>
        </CommandGroup>
      </CommandList>
    </CommandDialog>
  );
}
