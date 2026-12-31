"use client";

import { useEffect, useRef, useState } from "react";

import Link from "next/link";

import { ArrowLeft, Pin, PinOff, Search } from "lucide-react";
import { useShallow } from "zustand/react/shallow";

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import { APP_CONFIG } from "@/config/app-config";
import { rootUser } from "@/data/users";
import { customerRouteMinRank, rankOf } from "@/lib/plan-features";
import { createClient } from "@/lib/supabase/client";
import { sidebarItems } from "@/navigation/sidebar/sidebar-items";
import { usePreferencesStore } from "@/stores/preferences/preferences-provider";

import { EstadoMenu, useResumo } from "./estado-menu";
import { NavMain } from "./nav-main";
import { NavUser } from "./nav-user";

/** Menu solto: abre quando o mouse ou o teclado entra, fecha quando sai, e não some com um menu dele aberto. */
function useAbrirAoPassar(parado: boolean, espiando: boolean, setEspiando: (v: boolean) => void) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const caixa = ref.current?.closest<HTMLElement>('[data-slot="sidebar-container"]');
    if (!caixa || parado) return;
    let relogio: ReturnType<typeof setTimeout> | undefined;
    const depois = (v: boolean, ms: number) => {
      clearTimeout(relogio);
      relogio = setTimeout(() => {
        const preso =
          !v && (caixa.querySelector('[aria-haspopup="menu"][data-state="open"]') || caixa.matches(":hover"));
        if (!preso) setEspiando(v);
      }, ms);
    };
    const entrou = (e: PointerEvent) => e.pointerType !== "touch" && depois(true, 90);
    const saiu = () => depois(false, 180);
    const focou = (e: FocusEvent) => (e.target as HTMLElement).matches(":focus-visible") && depois(true, 0);
    const desfocou = (e: FocusEvent) => !caixa.contains(e.relatedTarget as Node | null) && depois(false, 120);
    // Um menu aberto (conta) prende a barra; ao fechar com o mouse fora, ela recolhe no próximo movimento.
    const moveu = (e: PointerEvent) => !caixa.contains(e.target as Node) && depois(false, 180);
    const tecla = (e: KeyboardEvent) => e.key === "Escape" && !caixa.matches(":hover") && setEspiando(false);
    caixa.addEventListener("pointerenter", entrou);
    caixa.addEventListener("pointerleave", saiu);
    caixa.addEventListener("focusin", focou);
    caixa.addEventListener("focusout", desfocou);
    if (espiando) {
      document.addEventListener("pointerdown", moveu);
      document.addEventListener("keydown", tecla);
    }
    return () => {
      clearTimeout(relogio);
      caixa.removeEventListener("pointerenter", entrou);
      caixa.removeEventListener("pointerleave", saiu);
      caixa.removeEventListener("focusin", focou);
      caixa.removeEventListener("focusout", desfocou);
      document.removeEventListener("pointerdown", moveu);
      document.removeEventListener("keydown", tecla);
    };
  }, [parado, espiando, setEspiando]);
  return ref;
}

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const { sidebarVariant, isSynced } = usePreferencesStore(
    useShallow((s) => ({ sidebarVariant: s.sidebarVariant, isSynced: s.isSynced })),
  );
  const { open, setOpen, isMobile, espiando, setEspiando } = useSidebar();
  const caixa = useAbrirAoPassar(open || isMobile, espiando, setEspiando);

  const variant = isSynced ? sidebarVariant : props.variant;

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
  const resumo = useResumo();

  return (
    <Sidebar {...props} variant={variant} collapsible="icon">
      <SidebarHeader ref={caixa}>
        <SidebarMenu>
          <SidebarMenuItem className="flex items-center gap-1">
            <SidebarMenuButton asChild tooltip={APP_CONFIG.name}>
              <Link href="/dashboard/default">
                <span className="flex aspect-square size-6 shrink-0 items-center justify-center rounded-md bg-emerald-700">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/logo.png" alt={APP_CONFIG.name} className="size-4 object-contain" />
                </span>
                <span className="truncate font-semibold text-base group-data-[collapsible=icon]:hidden">
                  {APP_CONFIG.name}
                </span>
              </Link>
            </SidebarMenuButton>
            {!isMobile && (open || espiando) && (
              <button
                type="button"
                onClick={() => {
                  setOpen(!open);
                  if (open) setEspiando(true);
                }}
                aria-pressed={open}
                aria-label={open ? "Soltar o menu" : "Fixar o menu aberto"}
                title={open ? "Soltar o menu (Ctrl+B)" : "Fixar o menu aberto (Ctrl+B)"}
                className="grid size-8 shrink-0 place-items-center rounded-md text-sidebar-foreground/60 outline-hidden transition-colors hover:bg-sidebar-accent hover:text-sidebar-foreground focus-visible:ring-2 focus-visible:ring-sidebar-ring aria-pressed:text-sidebar-foreground"
              >
                {open ? <PinOff className="size-4" /> : <Pin className="size-4" />}
              </button>
            )}
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton
              tooltip="Buscar (Ctrl+K)"
              onClick={() => window.dispatchEvent(new Event("abrir-busca"))}
              className="border border-sidebar-border bg-background text-muted-foreground group-data-[collapsible=icon]:border-transparent group-data-[collapsible=icon]:bg-transparent"
            >
              <Search />
              <span className="flex-1 truncate group-data-[collapsible=icon]:hidden">Ir para</span>
              <kbd className="rounded border px-1.5 font-mono text-[11px] group-data-[collapsible=icon]:hidden">⌘K</kbd>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <NavMain items={items} contagem={resumo?.contagem} />
      </SidebarContent>
      <SidebarFooter>
        <EstadoMenu resumo={resumo} />
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton asChild tooltip="Voltar ao site">
              <Link prefetch={false} href="/">
                <ArrowLeft />
                <span className="truncate group-data-[collapsible=icon]:hidden">Voltar ao site</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
        <NavUser user={rootUser} />
      </SidebarFooter>
    </Sidebar>
  );
}
