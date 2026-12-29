import type { ReactNode } from "react";

import type { Metadata } from "next";

import Abertura from "@/components/abertura";
import { CookieConsent } from "@/components/cookie-consent";
import SupportWidgets from "@/components/SupportWidgets";
import { ScrollFX } from "@/components/scroll-fx";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { APP_CONFIG } from "@/config/app-config";
import { fontVars } from "@/lib/fonts/registry";
import { PREFERENCE_DEFAULTS } from "@/lib/preferences/preferences-config";
import { ThemeBootScript } from "@/scripts/theme-boot";
import { PreferencesStoreProvider } from "@/stores/preferences/preferences-provider";

import "./globals.css";
import { DadosDoSite } from "@/app/(external)/legal/_components/dados-do-site";

const siteUrl = "https://manager.sysresearch.com.br";
const ogImage = `${siteUrl}/compartilhar.png`;

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  applicationName: APP_CONFIG.meta.title,
  title: { default: APP_CONFIG.meta.title, template: `%s · ${APP_CONFIG.meta.title}` },
  description: APP_CONFIG.meta.description,
  manifest: "/manifest.webmanifest",
  openGraph: {
    type: "website",
    url: siteUrl,
    siteName: APP_CONFIG.meta.title,
    title: APP_CONFIG.meta.title,
    description: APP_CONFIG.meta.description,
    locale: "pt_BR",
    images: [{ url: ogImage, width: 1200, height: 630, alt: APP_CONFIG.meta.title }],
  },
  twitter: {
    card: "summary_large_image",
    title: APP_CONFIG.meta.title,
    description: APP_CONFIG.meta.description,
    images: [ogImage],
  },
};

async function getBrandStyle(): Promise<string> {
  try {
    const { createClient } = await import("@supabase/supabase-js");
    const sb = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL || "",
      process.env.SUPABASE_SERVICE_ROLE || process.env.SUPABASE_SERVICE_ROLE_KEY || "",
      { auth: { autoRefreshToken: false, persistSession: false } },
    );
    const { data } = await sb.from("brand_settings").select("*").eq("id", 1).maybeSingle();
    const b = (data || {}) as Record<string, unknown>;
    // Só números entram no <style>: um texto vindo do banco não pode fechar a tag e injetar HTML.
    const px = (v: unknown, padrao: number) => {
      const n = Number(v);
      return Number.isFinite(n) && n > 0 && n < 1000 ? Math.round(n) : padrao;
    };
    return `:root{--logo-site-px:${px(b.logo_site_px, 40)}px;--logo-login-px:${px(b.logo_login_px, 48)}px;--logo-dashboard-px:${px(b.logo_dashboard_px, 36)}px;--logo-admin-px:${px(b.logo_admin_px, 36)}px;--favicon-px:${px(b.favicon_px, 32)}px;}`;
  } catch {
    return ":root{--logo-site-px:40px;--logo-login-px:48px;--logo-dashboard-px:36px;--logo-admin-px:36px;--favicon-px:32px;}";
  }
}

export default async function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  const { theme_mode, theme_preset, content_layout, navbar_style, sidebar_variant, sidebar_collapsible, font } =
    PREFERENCE_DEFAULTS;
  const brandStyle = await getBrandStyle();
  return (
    <html
      lang="pt-BR"
      data-theme-mode={theme_mode}
      data-theme-preset={theme_preset}
      data-content-layout={content_layout}
      data-navbar-style={navbar_style}
      data-sidebar-variant={sidebar_variant}
      data-sidebar-collapsible={sidebar_collapsible}
      data-font={font}
      suppressHydrationWarning
    >
      <head>
        {/* Applies theme and layout preferences on load to avoid flicker and unnecessary server rerenders. */}
        <ThemeBootScript />
      </head>
      <body className={`${fontVars} min-h-screen antialiased`}>
        <Abertura />
        <script src="/topo.js" defer />
        {/* biome-ignore lint/security/noDangerouslySetInnerHtml: CSS montado no servidor só com números validados em getBrandStyle */}
        <style dangerouslySetInnerHTML={{ __html: brandStyle }} />
        <ScrollFX />
        <TooltipProvider>
          <PreferencesStoreProvider
            themeMode={theme_mode}
            themePreset={theme_preset}
            contentLayout={content_layout}
            navbarStyle={navbar_style}
            font={font}
          >
            {children}
            <Toaster />
          </PreferencesStoreProvider>
        </TooltipProvider>
        <SupportWidgets />
        <CookieConsent />
        <DadosDoSite />
      </body>
    </html>
  );
}
