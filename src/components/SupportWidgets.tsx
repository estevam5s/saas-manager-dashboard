"use client";

import { useEffect } from "react";

import { usePathname } from "next/navigation";

import ChatwootLoader from "@/app/ChatwootLoader";
import ChatWidgetMount from "@/components/ChatWidgetMount";

// Os chats de suporte ficam só no site público. No painel, na vitrine, no login e no 2FA não aparecem.
const SEM_CHAT = ["/dashboard", "/auth", "/2fa", "/vitrine", "/admin"];

export default function SupportWidgets() {
  const pathname = usePathname() || "/";
  const oculto = SEM_CHAT.some((p) => pathname === p || pathname.startsWith(p + "/")) || pathname.endsWith("/vitrine");

  // O Chatwoot, uma vez carregado, continua na página: escondemos a bolha ao entrar no painel.
  useEffect(() => {
    const cw = (window as unknown as { $chatwoot?: { toggleBubbleVisibility?: (v: "show" | "hide") => void } })
      .$chatwoot;
    cw?.toggleBubbleVisibility?.(oculto ? "hide" : "show");
    document.documentElement.toggleAttribute("data-sem-chat", oculto);
  }, [oculto]);

  if (oculto) return null;
  return (
    <>
      <ChatWidgetMount appName="SaaS Manager" accent="#7c3aed" />
      <ChatwootLoader />
    </>
  );
}
