"use client";

import { useEffect, useState } from "react";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { ChevronDown, Plus } from "lucide-react";

import {
  SidebarGroup,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import { cn } from "@/lib/utils";
import type { NavGroup } from "@/navigation/sidebar/sidebar-items";

const GUARDA = "menu_grupos_fechados";

export function NavMain({
  items,
  contagem,
}: {
  readonly items: readonly NavGroup[];
  readonly contagem?: Record<string, { n: number; alerta?: boolean }>;
}) {
  const path = usePathname();
  const { setOpenMobile } = useSidebar();
  const [fechados, setFechados] = useState<number[]>([]);
  useEffect(() => {
    try {
      setFechados(JSON.parse(localStorage.getItem(GUARDA) ?? "[]"));
    } catch {
      /* sem armazenamento: todos abertos */
    }
  }, []);
  const ativo = (url: string) => path === url || path.startsWith(`${url}/`);
  const virar = (id: number) =>
    setFechados((f) => {
      const novo = f.includes(id) ? f.filter((x) => x !== id) : [...f, id];
      try {
        localStorage.setItem(GUARDA, JSON.stringify(novo));
      } catch {
        /* só não lembra na próxima visita */
      }
      return novo;
    });

  return (
    <>
      <SidebarGroup className="pb-1">
        <SidebarGroupContent>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton
                asChild
                tooltip="Novo produto"
                className="bg-primary text-primary-foreground hover:bg-primary/90 hover:text-primary-foreground active:bg-primary/90 active:text-primary-foreground"
              >
                <Link href="/dashboard/products?novo=1" onClick={() => setOpenMobile(false)}>
                  <Plus />
                  <span>Novo produto</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarGroupContent>
      </SidebarGroup>
      {items.map((grupo) => {
        // O grupo da tela aberta nunca some, senão a pessoa perde onde está.
        const fechado = fechados.includes(grupo.id) && !grupo.items.some((i) => ativo(i.url));
        return (
          <SidebarGroup key={grupo.id} className="py-1">
            {grupo.label && (
              <button
                type="button"
                onClick={() => virar(grupo.id)}
                aria-expanded={!fechado}
                className="group/rotulo flex h-8 items-center justify-between whitespace-nowrap rounded-md px-2 font-medium text-[12px] text-sidebar-foreground/60 outline-hidden hover:text-sidebar-foreground focus-visible:ring-2 focus-visible:ring-sidebar-ring group-data-[collapsible=icon]:hidden"
              >
                {grupo.label}
                <ChevronDown
                  className={cn(
                    "size-3.5 transition-transform duration-200 motion-reduce:transition-none",
                    fechado && "-rotate-90",
                  )}
                  aria-hidden
                />
              </button>
            )}
            {/* Recolhido em ícones, os grupos ficam separados por um traço. */}
            <span
              className="mx-2 mb-1 hidden border-sidebar-border border-t group-data-[collapsible=icon]:block"
              aria-hidden
            />
            <SidebarGroupContent
              className={cn(
                "grid transition-[grid-template-rows] duration-[260ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
                fechado ? "grid-rows-[0fr] group-data-[collapsible=icon]:grid-rows-[1fr]" : "grid-rows-[1fr]",
              )}
            >
              <SidebarMenu className="min-h-0 overflow-hidden" inert={fechado || undefined}>
                {grupo.items.map((item) => {
                  const c = contagem?.[item.url];
                  const aqui = ativo(item.url);
                  return (
                    <SidebarMenuItem key={item.url}>
                      {aqui && (
                        <span
                          className="absolute inset-y-2 left-0 w-[3px] rounded-full bg-[var(--bt-linha)]"
                          aria-hidden
                        />
                      )}
                      <SidebarMenuButton asChild tooltip={item.title} isActive={aqui}>
                        <Link
                          href={item.url}
                          aria-current={path === item.url ? "page" : undefined}
                          onClick={() => setOpenMobile(false)}
                        >
                          {item.icon && <item.icon />}
                          <span className="flex-1 truncate">{item.title}</span>
                          {!!c?.n && (
                            <span
                              className={cn(
                                "min-w-6 rounded-full px-1.5 py-0.5 text-center font-mono text-[11px] tabular-nums group-data-[collapsible=icon]:hidden",
                                c.alerta
                                  ? "bg-destructive/12 text-destructive"
                                  : "bg-sidebar-accent text-sidebar-foreground/70",
                              )}
                            >
                              {c.n > 999 ? "999+" : c.n}
                            </span>
                          )}
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        );
      })}
    </>
  );
}
