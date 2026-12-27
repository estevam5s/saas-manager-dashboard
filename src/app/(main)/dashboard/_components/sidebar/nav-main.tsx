"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { PlusCircleIcon } from "lucide-react";

import {
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import type { NavGroup } from "@/navigation/sidebar/sidebar-items";

export function NavMain({ items }: { readonly items: readonly NavGroup[] }) {
  const path = usePathname();
  const { setOpenMobile } = useSidebar();
  const ativo = (url: string) => path === url || path.startsWith(`${url}/`);

  return (
    <>
      <SidebarGroup>
        <SidebarGroupContent>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton
                asChild
                tooltip="Novo produto SaaS"
                className="bg-primary text-primary-foreground hover:bg-primary/90 hover:text-primary-foreground active:bg-primary/90 active:text-primary-foreground"
              >
                <Link href="/dashboard/products?novo=1" onClick={() => setOpenMobile(false)}>
                  <PlusCircleIcon />
                  <span>Novo SaaS</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarGroupContent>
      </SidebarGroup>
      {items.map((group) => (
        <SidebarGroup key={group.id} className="py-0">
          {group.label && <SidebarGroupLabel className="whitespace-nowrap">{group.label}</SidebarGroupLabel>}
          <SidebarGroupContent>
            <SidebarMenu>
              {group.items.map((item) => (
                <SidebarMenuItem key={item.url}>
                  <SidebarMenuButton asChild tooltip={item.title} isActive={ativo(item.url)}>
                    <Link
                      href={item.url}
                      aria-current={path === item.url ? "page" : undefined}
                      onClick={() => setOpenMobile(false)}
                    >
                      {item.icon && <item.icon />}
                      <span>{item.title}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      ))}
    </>
  );
}
