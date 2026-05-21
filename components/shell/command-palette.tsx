"use client";

import { useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import {
  Cable,
  HardDrive,
  MessageSquare,
  Moon,
  Network,
  Plus,
  Send,
  Server,
  Shield,
  Sparkles,
  Sun,
  Terminal,
  Trash2,
  Waypoints,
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
import { useRecents, type RecentResource } from "@/lib/hooks/use-recents";

function relTime(ms: number): string {
  const diff = Date.now() - ms;
  if (diff < 60_000) return "just now";
  if (diff < 60 * 60_000) return `${Math.round(diff / 60_000)}m ago`;
  if (diff < 24 * 60 * 60_000) return `${Math.round(diff / (60 * 60_000))}h ago`;
  return `${Math.round(diff / (24 * 60 * 60_000))}d ago`;
}

function hrefFor(r: RecentResource): string {
  if (r.kind === "bucket") {
    const qs = new URLSearchParams({ bucket: r.name });
    if (r.secondary) qs.set("prefix", r.secondary);
    return `/s3?${qs.toString()}`;
  }
  if (r.kind === "instance") {
    return `/ec2?instance=${encodeURIComponent(r.name)}`;
  }
  if (r.kind === "vpc") return `/vpc?vpc=${encodeURIComponent(r.name)}`;
  if (r.kind === "sg") return `/security-groups?sg=${encodeURIComponent(r.name)}`;
  if (r.kind === "rt") return `/route-tables?rt=${encodeURIComponent(r.name)}`;
  if (r.kind === "igw") return `/internet-gateways?igw=${encodeURIComponent(r.name)}`;
  return `/sqs?queue=${encodeURIComponent(r.name)}`;
}

function recentMeta(r: RecentResource): { Icon: typeof HardDrive; label: string } {
  if (r.kind === "bucket") return { Icon: HardDrive, label: "S3 bucket" };
  if (r.kind === "queue") return { Icon: MessageSquare, label: "SQS queue" };
  if (r.kind === "vpc") return { Icon: Network, label: "VPC" };
  if (r.kind === "instance") return { Icon: Server, label: "EC2 instance" };
  if (r.kind === "rt") return { Icon: Waypoints, label: "Route table" };
  if (r.kind === "igw") return { Icon: Cable, label: "Internet gateway" };
  return { Icon: Shield, label: "Security group" };
}

export function CommandPalette({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const router = useRouter();
  const { setTheme, resolvedTheme } = useTheme();
  const { recents, clear: clearRecents } = useRecents();

  const recentsView = useMemo(() => recents.slice(0, 6), [recents]);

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

        {recentsView.length > 0 && (
          <>
            <CommandGroup heading="Recent">
              {recentsView.map((r) => {
                const { Icon, label } = recentMeta(r);
                const meta = `${label} · ${relTime(r.visitedAt)}`;
                return (
                  <CommandItem
                    key={`${r.kind}:${r.name}`}
                    value={`recent ${r.name} ${r.kind}`}
                    onSelect={() => go(hrefFor(r))}
                  >
                    <Icon className="size-4" />
                    <span>{r.name}</span>
                    <span className="ml-auto text-[11.5px] text-[color:var(--text-faint)]">
                      {meta}
                    </span>
                  </CommandItem>
                );
              })}
              <CommandItem
                value="clear recents"
                onSelect={() => clearRecents()}
                className="text-[color:var(--text-muted)]"
              >
                <Trash2 className="size-4" />
                <span>Clear recent resources</span>
              </CommandItem>
            </CommandGroup>
            <CommandSeparator />
          </>
        )}

        <CommandGroup heading="Actions">
          <CommandItem
            value="action create bucket"
            onSelect={() => go("/s3?action=create")}
          >
            <Plus className="size-4" />
            <span>Create bucket</span>
            <span className="ml-auto text-[11.5px] text-[color:var(--text-faint)]">S3</span>
          </CommandItem>
          <CommandItem
            value="action create queue"
            onSelect={() => go("/sqs?action=create")}
          >
            <Plus className="size-4" />
            <span>Create queue</span>
            <span className="ml-auto text-[11.5px] text-[color:var(--text-faint)]">SQS</span>
          </CommandItem>
          <CommandItem
            value="action send message"
            onSelect={() => go("/sqs")}
          >
            <Send className="size-4" />
            <span>Send message</span>
            <span className="ml-auto text-[11.5px] text-[color:var(--text-faint)]">SQS</span>
          </CommandItem>
          <CommandItem
            value="action sdk snippet s3"
            onSelect={() => go("/s3?action=snippet")}
          >
            <Terminal className="size-4" />
            <span>Get S3 SDK snippet</span>
            <span className="ml-auto text-[11.5px] text-[color:var(--text-faint)]">
              boto3 · JS · Java · CLI
            </span>
          </CommandItem>
          <CommandItem
            value="action launch instance"
            onSelect={() => go("/ec2?action=create")}
          >
            <Plus className="size-4" />
            <span>Launch instance</span>
            <span className="ml-auto text-[11.5px] text-[color:var(--text-faint)]">EC2</span>
          </CommandItem>
          <CommandItem
            value="action sdk snippet ec2"
            onSelect={() => go("/ec2?action=snippet")}
          >
            <Terminal className="size-4" />
            <span>Get EC2 SDK snippet</span>
            <span className="ml-auto text-[11.5px] text-[color:var(--text-faint)]">
              boto3 · JS · Java · CLI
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
                      : s.slug === "ec2"
                        ? "/ec2"
                        : s.slug === "vpc"
                          ? "/vpc"
                          : s.slug === "security-groups"
                            ? "/security-groups"
                            : s.slug === "route-tables"
                              ? "/route-tables"
                              : s.slug === "internet-gateways"
                                ? "/internet-gateways"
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
