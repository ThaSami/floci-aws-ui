"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ExternalLink, Star } from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
} from "@/components/ui/sidebar";
import { Badge } from "@/components/ui/badge";
import { SERVICES, SERVICE_GROUPS, type Service } from "@/lib/services";
import { ServiceIcon, GROUP_ICONS } from "@/components/shell/service-icon";

function hrefForService(s: Service) {
  if (s.slug === "s3") return "/s3";
  if (s.slug === "sqs") return "/sqs";
  return `/services/${s.slug}`;
}

export function AppSidebar() {
  const pathname = usePathname();
  const activeServices = SERVICES.filter((s) => s.active);

  return (
    <Sidebar collapsible="icon" variant="inset">
      <SidebarHeader>
        <Link
          href="/"
          className="flex items-center gap-2.5 px-2 py-1.5 group-data-[collapsible=icon]:px-1.5"
        >
          <span className="grid size-7 place-items-center rounded-md bg-primary text-primary-foreground font-semibold text-sm">
            f
          </span>
          <div className="flex flex-col group-data-[collapsible=icon]:hidden">
            <span className="text-sm font-semibold leading-tight">Floci UI</span>
            <span className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground leading-tight">
              v0.1.0 · dev
            </span>
          </div>
        </Link>
      </SidebarHeader>

      <SidebarContent>
        {activeServices.length > 0 && (
          <SidebarGroup>
            <SidebarGroupLabel>Active</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {activeServices.map((s) => {
                  const href = hrefForService(s);
                  const isActive =
                    pathname === href || pathname.startsWith(`${href}/`);
                  return (
                    <SidebarMenuItem key={s.slug}>
                      <SidebarMenuButton
                        render={<Link href={href} />}
                        isActive={isActive}
                        tooltip={s.name}
                      >
                        <ServiceIcon slug={s.slug} />
                        <span>{s.name}</span>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        )}

        {SERVICE_GROUPS.map((group) => {
          const items = SERVICES.filter((s) => s.group === group && !s.active);
          if (items.length === 0) return null;
          const GroupIcon = GROUP_ICONS[group];
          return (
            <SidebarGroup key={group}>
              <SidebarGroupLabel className="flex items-center gap-1.5">
                {GroupIcon && <GroupIcon className="size-3" />}
                {group}
              </SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {items.map((s) => {
                    const href = hrefForService(s);
                    const isActive =
                      pathname === href || pathname.startsWith(`${href}/`);
                    return (
                      <SidebarMenuItem key={s.slug}>
                        <SidebarMenuButton
                          render={<Link href={href} />}
                          isActive={isActive}
                          tooltip={`${s.name} — coming soon`}
                          className="text-muted-foreground"
                        >
                          <ServiceIcon slug={s.slug} />
                          <span>{s.name}</span>
                          <Badge
                            variant="outline"
                            className="ml-auto h-4 px-1 text-[9px] font-mono uppercase tracking-wider group-data-[collapsible=icon]:hidden"
                          >
                            soon
                          </Badge>
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    );
                  })}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          );
        })}
      </SidebarContent>

      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              render={
                <a
                  href="https://github.com/ThaSami/floci-ui"
                  target="_blank"
                  rel="noopener noreferrer"
                />
              }
              tooltip="Star on GitHub"
              className="text-muted-foreground"
            >
              <Star />
              <span>Star on GitHub</span>
              <ExternalLink className="ml-auto size-3 group-data-[collapsible=icon]:hidden" />
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>

      <SidebarRail />
    </Sidebar>
  );
}
