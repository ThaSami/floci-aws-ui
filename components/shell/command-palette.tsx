"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import {
  Download,
  HardDrive,
  MessageSquare,
  Moon,
  Plus,
  RotateCcw,
  Send,
  Sparkles,
  Sun,
  Terminal,
} from "lucide-react";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";
import { SERVICES } from "@/lib/services";
import { ServiceIcon } from "@/components/shell/service-icon";

const RECENT = [
  {
    id: "r1",
    name: "analytics-staging-2025",
    meta: "S3 bucket · 4d ago",
    icon: HardDrive,
    href: "/s3?bucket=analytics-staging-2025",
  },
  {
    id: "r2",
    name: "floci-images-dev",
    meta: "S3 bucket · 1h ago",
    icon: HardDrive,
    href: "/s3?bucket=floci-images-dev",
  },
  {
    id: "r3",
    name: "order-events.fifo",
    meta: "SQS queue · 12m ago",
    icon: MessageSquare,
    href: "/sqs?queue=order-events.fifo",
  },
] as const;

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
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        onOpenChange(!open);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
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
      description="Jump to a service, resource, or action."
      className="max-w-[580px]"
    >
      <CommandInput placeholder="Search resources, services, actions…" />
      <CommandList className="max-h-[60vh] min-h-[380px]">
        <CommandEmpty>
          <div className="px-6 py-12 text-center text-[color:var(--text-muted)]">
            <Sparkles className="mx-auto size-5 text-[color:var(--text-faint)]" aria-hidden />
            <div className="mt-2 text-[14px] font-medium text-[color:var(--text-1)]">
              No results
            </div>
            <div className="mt-1 text-[12px]">
              Try a service, action, or recent resource name.
            </div>
          </div>
        </CommandEmpty>

        <CommandGroup heading="Recent">
          {RECENT.map((r) => (
            <CommandItem
              key={r.id}
              value={`recent ${r.name}`}
              onSelect={() => go(r.href)}
            >
              <r.icon className="size-4" />
              <span>{r.name}</span>
              <span className="ml-auto text-[11.5px] text-[color:var(--text-faint)]">
                {r.meta}
              </span>
            </CommandItem>
          ))}
        </CommandGroup>

        <CommandSeparator />

        <CommandGroup heading="Actions">
          <CommandItem value="action create bucket" onSelect={() => go("/s3")}>
            <Plus className="size-4" />
            <span>Create bucket</span>
            <span className="ml-auto text-[11.5px] text-[color:var(--text-faint)]">S3</span>
          </CommandItem>
          <CommandItem value="action create queue" onSelect={() => go("/sqs")}>
            <Plus className="size-4" />
            <span>Create queue</span>
            <span className="ml-auto text-[11.5px] text-[color:var(--text-faint)]">SQS</span>
          </CommandItem>
          <CommandItem value="action send message" onSelect={() => go("/sqs")}>
            <Send className="size-4" />
            <span>Send message</span>
            <span className="ml-auto text-[11.5px] text-[color:var(--text-faint)]">SQS</span>
          </CommandItem>
          <CommandItem value="action sdk snippet">
            <Terminal className="size-4" />
            <span>Get SDK snippet</span>
            <span className="ml-auto text-[11.5px] text-[color:var(--text-faint)]">
              Floci endpoint
            </span>
          </CommandItem>
          <CommandItem value="action reset data">
            <RotateCcw className="size-4" />
            <span>Reset all data</span>
            <span className="ml-auto text-[11.5px] text-[color:var(--text-faint)]">
              Floci · destructive
            </span>
          </CommandItem>
          <CommandItem value="action download compose">
            <Download className="size-4" />
            <span>Download Docker compose</span>
            <span className="ml-auto text-[11.5px] text-[color:var(--text-faint)]">
              Quickstart
            </span>
          </CommandItem>
          <CommandItem
            value="action toggle theme"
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

        <CommandSeparator />

        <CommandGroup heading="Services">
          {SERVICES.map((s) => (
            <CommandItem
              key={s.slug}
              value={`service ${s.name} ${s.slug} ${s.group}`}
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
              <span className="ml-auto text-[11.5px] text-[color:var(--text-faint)]">
                {s.group}
                {s.active ? " · Active" : " · Coming soon"}
              </span>
            </CommandItem>
          ))}
        </CommandGroup>
      </CommandList>

      <div className="flex items-center gap-3.5 border-t border-[color:var(--border-soft)] px-4 py-2.5 text-[11.5px] text-[color:var(--text-muted)]">
        <span className="inline-flex items-center gap-1">
          <kbd className="fci-kbd">↑</kbd>
          <kbd className="fci-kbd">↓</kbd>
          <span className="ml-0.5">navigate</span>
        </span>
        <span className="inline-flex items-center gap-1">
          <kbd className="fci-kbd">↵</kbd>
          <span>open</span>
        </span>
        <span className="inline-flex items-center gap-1">
          <kbd className="fci-kbd">ESC</kbd>
          <span>close</span>
        </span>
        <span className="ml-auto inline-flex items-center gap-1.5 text-[color:var(--accent-text)]">
          <Sparkles className="size-3" aria-hidden />
          <span>Powered by Floci local</span>
        </span>
      </div>
    </CommandDialog>
  );
}
