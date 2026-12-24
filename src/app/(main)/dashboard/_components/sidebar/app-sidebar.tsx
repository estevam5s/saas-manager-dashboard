"use client";

import { useEffect, useState } from "react";

import Link from "next/link";

import { ArrowLeft, CircleHelp, ClipboardList, Database, File, Search, Settings } from "lucide-react";
import { useShallow } from "zustand/react/shallow";

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import { APP_CONFIG } from "@/config/app-config";
import { rootUser } from "@/data/users";
import { customerRouteMinRank, rankOf } from "@/lib/plan-features";
import { createClient } from "@/lib/supabase/client";
import { sidebarItems } from "@/navigation/sidebar/sidebar-items";
import { usePreferencesStore } from "@/stores/preferences/preferences-provider";

import { NavMain } from "./nav-main";
import { NavUser } from "./nav-user";

const _data = {
  navSecondary: [
    {
      title: "Settings",
      url: "#",
      icon: Settings,
    },
    {
      title: "Get Help",
      url: "#",
      icon: CircleHelp,
    },
    {
      title: "Search",
      url: "#",
      icon: Search,
    },
  ],
  documents: [
    {
      name: "Data Library",
      url: "#",
      icon: Database,
    },
    {
      name: "Reports",
      url: "#",
      icon: ClipboardList,
    },
    {
      name: "Word Assistant",
      url: "#",
      icon: File,
    },
  ],
};

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const { sidebarVariant, sidebarCollapsible, isSynced } = usePreferencesStore(
    useShallow((s) => ({
      sidebarVariant: s.sidebarVariant,
      sidebarCollapsible: s.sidebarCollapsible,
      isSynced: s.isSynced,
    })),
  );

  const variant = isSynced ? sidebarVariant : props.variant;
  const collapsible = isSynced ? sidebarCollapsible : props.collapsible;

  // Navegação por papel/plano: admin vê tudo; cliente vê só o que o plano libera.
  const [navItems, setNavItems] = useState<typeof sidebarItems | null>(null);

  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      const user = session?.user;
      if (!user) return setNavItems(sidebarItems);
      const role = (user.app_metadata as { role?: string } | null)?.role;
      if (role === "admin") return setNavItems(sidebarItems);

      const { data: sub } = await supabase.from("subscriptions").select("plan_slug").maybeSingle();
      const rank = rankOf(sub?.plan_slug);
      const filtered = sidebarItems
        .map((group) => ({
          ...group,
          items: group.items.filter((item) => {
            const min = customerRouteMinRank(item.url);
            return min !== null && rank >= min;
          }),
        }))
        .filter((group) => group.items.length > 0);
      setNavItems(filtered);
    });
  }, []);

  // Enquanto carrega o papel, não renderiza itens (evita "flash" de itens admin p/ cliente).
  const items = navItems ?? [];

  return (
    <Sidebar {...props} variant={variant} collapsible={collapsible}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton asChild tooltip={APP_CONFIG.name}>
              <Link href="/dashboard/default">
                <span className="flex aspect-square size-6 shrink-0 items-center justify-center rounded-md bg-gradient-to-br from-emerald-500 to-teal-700">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/logo.png" alt={APP_CONFIG.name} className="size-4 object-contain" />
                </span>
                <span className="truncate font-semibold text-base group-data-[collapsible=icon]:hidden">
                  {APP_CONFIG.name}
                </span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton asChild tooltip="Voltar ao site">
              <Link prefetch={false} href="/">
                <ArrowLeft />
                <span className="truncate group-data-[collapsible=icon]:hidden">Voltar ao site</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <NavMain items={items} />
        {/* <NavDocuments items={data.documents} /> */}
        {/* <NavSecondary items={data.navSecondary} className="mt-auto" /> */}
      </SidebarContent>
      <SidebarFooter>
        <NavUser user={rootUser} />
      </SidebarFooter>
    </Sidebar>
  );
}
