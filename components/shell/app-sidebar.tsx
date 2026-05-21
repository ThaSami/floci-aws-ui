"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useReducer, useRef, useState } from "react";
import { ArrowUp, ChevronDown, ExternalLink, LayoutDashboard, Search, Star } from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarRail,
} from "@/components/ui/sidebar";
import { SERVICE_GROUPS, SERVICES, type Service } from "@/lib/services";
import { getVoteStore } from "@/lib/hooks/use-votes";
import { useInstanceCount } from "@/lib/hooks/use-instance-count";
import { ThemeToggle } from "@/components/shell/theme-toggle";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

function hrefForService(s: Service) {
  if (s.slug === "s3") return "/s3";
  if (s.slug === "sqs") return "/sqs";
  if (s.slug === "ec2") return "/ec2";
  if (s.slug === "vpc") return "/vpc";
  if (s.slug === "security-groups") return "/security-groups";
  if (s.slug === "route-tables") return "/route-tables";
  if (s.slug === "internet-gateways") return "/internet-gateways";
  return `/services/${s.slug}`;
}

export function AppSidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(SERVICE_GROUPS.map((g) => [g, true])),
  );
  const searchRef = useRef<HTMLInputElement>(null);
  const instanceCount = useInstanceCount();

  // Subscribe to the shared vote store so vote pills re-render in sync with
  // the coming-soon page. ensureHydrated() defers the localStorage read until
  // after mount so SSR / first client paint match.
  const [, force] = useReducer((x: number) => x + 1, 0);
  useEffect(() => {
    getVoteStore().ensureHydrated();
    return getVoteStore().subscribe(force);
  }, []);

  // `/` from anywhere focuses the sidebar filter.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "/") return;
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;
      e.preventDefault();
      searchRef.current?.focus();
      searchRef.current?.select();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  const filterMatch = (s: Service) => {
    if (!search) return true;
    const q = search.toLowerCase();
    return s.name.toLowerCase().includes(q) || s.description.toLowerCase().includes(q);
  };

  const isActive = (href: string) =>
    pathname === href || pathname.startsWith(`${href}/`);

  return (
    <Sidebar
      collapsible="icon"
      style={{ "--sidebar-width": "var(--sidebar-w)" } as React.CSSProperties}
    >
      {/* Brand block — height matches topbar so the rule lines up. */}
      <SidebarHeader className="border-b border-[var(--border-soft)] px-3.5 py-2.5 group-data-[collapsible=icon]:px-1.5">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="fci-logo">F</span>
          <span className="flex flex-col leading-tight group-data-[collapsible=icon]:hidden">
            <span className="text-[14px] font-semibold tracking-[-0.01em]">Floci</span>
            <span className="mt-[3px] text-[10.5px] uppercase tracking-[0.04em] text-[color:var(--text-muted)]">
              v0.18.3 · local
            </span>
          </span>
        </Link>
      </SidebarHeader>

      <SidebarContent className="bg-[color:var(--bg-sunken)] gap-0 px-2">
        {/* Filter input */}
        <div className="relative px-2 pt-3 pb-2 group-data-[collapsible=icon]:hidden">
          <Search
            className="pointer-events-none absolute left-4 top-1/2 size-3.5 -translate-y-1/2 text-[color:var(--text-muted)]"
            aria-hidden
          />
          <input
            ref={searchRef}
            type="text"
            placeholder="Filter services…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onFocus={(e) => e.target.select()}
            className="h-[30px] w-full rounded-[7px] border border-[color:var(--border)] bg-[color:var(--surface)] pl-7 pr-9 text-[13px] text-[color:var(--text)] outline-none transition-colors placeholder:text-[color:var(--text-faint)] focus:border-[color:var(--border-strong)] focus:bg-[color:var(--elevated)]"
          />
          <span className="fci-kbd absolute right-4 top-1/2 -translate-y-1/2">/</span>
        </div>

        {/* Dashboard (top-level, not in any group). */}
        <nav className="px-1 pb-1">
          <SidebarItem
            href="/"
            active={pathname === "/"}
            icon={<LayoutDashboard className="size-[15px]" />}
            label="Dashboard"
            indent={false}
          />
        </nav>

        {/* Service groups */}
        <div className="flex-1 overflow-y-auto px-1 pb-3">
          {SERVICE_GROUPS.map((group) => {
            const items = SERVICES.filter((s) => s.group === group && filterMatch(s));
            if (search && items.length === 0) return null;
            const open = search ? true : (openGroups[group] ?? true);
            return (
              <div key={group} className="pt-1 pb-0.5">
                <button
                  type="button"
                  onClick={() => setOpenGroups((s) => ({ ...s, [group]: !s[group] }))}
                  className="group flex w-full items-center gap-2 px-2.5 pt-2 pb-1 text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[color:var(--text-muted)] hover:text-[color:var(--text-1)] group-data-[collapsible=icon]:hidden"
                >
                  <span>{group}</span>
                  <ChevronDown
                    className={cn(
                      "ml-auto size-3 opacity-55 transition-transform",
                      !open && "-rotate-90",
                    )}
                  />
                </button>
                <div className={cn("flex flex-col gap-px py-0.5", !open && "hidden")}>
                  {items.map((s) => {
                    const href = hrefForService(s);
                    const badge =
                      s.slug === "ec2" ? (
                        <span className="ml-auto inline-flex h-4 items-center gap-1 rounded-[4px] border border-[color:var(--ok-soft-border)] bg-[color:var(--ok-soft)] px-1.5 text-[10px] font-semibold tracking-[0.04em] uppercase text-[color:color-mix(in_oklab,var(--ok)_55%,var(--text))] group-data-[collapsible=icon]:hidden">
                          <span className="size-1.5 rounded-full bg-[color:var(--ok)]" />
                          {instanceCount} running
                        </span>
                      ) : undefined;
                    return (
                      <SidebarItem
                        key={s.slug}
                        href={href}
                        active={isActive(href)}
                        label={s.name}
                        comingSoon={!s.active}
                        slug={s.slug}
                        badge={badge}
                        onVoteToast={(name) =>
                          toast.success("Vote recorded", {
                            description: `+1 for ${name}. Thanks for the signal.`,
                          })
                        }
                        onNavigate={() => router.push(href)}
                      />
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </SidebarContent>

      <SidebarFooter className="border-t border-[color:var(--border-soft)] bg-[color:var(--bg-sunken)] flex-row items-center gap-2 px-3 py-2.5">
        <a
          href="https://github.com/ThaSami/floci-ui"
          target="_blank"
          rel="noopener noreferrer"
          className="flex flex-1 items-center gap-2 rounded-[7px] border border-[color:var(--border-soft)] bg-[color:var(--surface)] px-2.5 py-1.5 transition-colors hover:bg-[color:var(--surface-2)] hover:border-[color:var(--border)] group-data-[collapsible=icon]:flex-none group-data-[collapsible=icon]:justify-center"
        >
          <Star className="size-3.5 text-[color:var(--text-1)]" />
          <span className="text-[12.5px] font-semibold tabular-nums group-data-[collapsible=icon]:hidden">
            11.4k
          </span>
          <span className="ml-auto text-[11px] text-[color:var(--text-muted)] group-data-[collapsible=icon]:hidden">
            stars
          </span>
          <ExternalLink className="size-3 text-[color:var(--text-faint)] group-data-[collapsible=icon]:hidden" />
        </a>
        <ThemeToggle />
      </SidebarFooter>

      <SidebarRail />
    </Sidebar>
  );
}

function SidebarItem({
  href,
  active,
  icon,
  label,
  comingSoon,
  slug,
  badge,
  onVoteToast,
  onNavigate,
  indent = true,
}: {
  href: string;
  active: boolean;
  icon?: React.ReactNode;
  label: string;
  comingSoon?: boolean;
  slug?: string;
  badge?: React.ReactNode;
  onVoteToast?: (name: string) => void;
  onNavigate?: () => void;
  indent?: boolean;
}) {
  const store = getVoteStore();
  const voted = slug ? store.hasVoted(slug) : false;
  const count = slug ? store.getCount(slug) : 0;

  return (
    <Link
      href={href}
      onClick={onNavigate}
      className={cn(
        "group/item relative flex h-[30px] items-center gap-2 rounded-md pr-2.5 text-[13px] transition-colors",
        indent ? "pl-[26px]" : "pl-[10px]",
        active
          ? "bg-[color:var(--accent-soft)] text-[color:var(--accent-text)]"
          : comingSoon
            ? "text-[color:var(--text-muted)] hover:bg-[color:var(--surface-2)] hover:text-[color:var(--text)]"
            : "text-[color:var(--text-1)] hover:bg-[color:var(--surface-2)] hover:text-[color:var(--text)]",
      )}
    >
      {active && (
        <span
          aria-hidden
          className="absolute left-2 top-1/2 h-[14px] w-[3px] -translate-y-1/2 rounded-sm bg-[color:var(--accent)]"
        />
      )}
      {icon && <span className="text-[color:var(--text-1)]">{icon}</span>}
      <span className="flex-1 truncate group-data-[collapsible=icon]:hidden">{label}</span>
      {!comingSoon && !icon && badge ? (
        badge
      ) : !comingSoon && !icon ? (
        <span className="ml-auto inline-flex h-4 items-center gap-1 rounded-[4px] border border-[color:var(--ok-soft-border)] bg-[color:var(--ok-soft)] px-1.5 text-[10px] font-semibold tracking-[0.04em] uppercase text-[color:color-mix(in_oklab,var(--ok)_55%,var(--text))] group-data-[collapsible=icon]:hidden">
          <span className="size-1.5 rounded-full bg-[color:var(--ok)]" />
          Active
        </span>
      ) : null}
      {comingSoon && slug && (
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            if (voted) return;
            const ok = getVoteStore().vote(slug);
            if (ok) onVoteToast?.(label);
          }}
          aria-label={voted ? `Voted for ${label}` : `Vote for ${label}`}
          className={cn(
            "ml-auto inline-flex h-[18px] items-center gap-[3px] rounded-[4px] border px-1.5 text-[10.5px] tabular-nums transition-all group-data-[collapsible=icon]:hidden",
            voted
              ? "border-[color:var(--accent-soft-border)] bg-[color:var(--accent-soft)] text-[color:var(--accent-text)] opacity-100"
              : "border-[color:var(--border-soft)] bg-[color:var(--surface-3)] text-[color:var(--text-muted)] opacity-0 translate-x-1 group-hover/item:opacity-100 group-hover/item:translate-x-0 hover:border-[color:var(--accent-soft-border)] hover:bg-[color:var(--accent-soft)] hover:text-[color:var(--accent-text)]",
          )}
        >
          <ArrowUp className="size-2.5" strokeWidth={2.2} />
          <span>{count}</span>
        </button>
      )}
    </Link>
  );
}
