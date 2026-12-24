"use client";
import { useEffect } from "react";
// Chatwoot (VPS) — widget de suporte oficial, igual ao do pytrack (saudação, pré-chat,
// artigos, emoji, anexos). Inbox própria do saas-manager ("Saastra Site").
export default function ChatwootLoader() {
  useEffect(() => {
    if (document.getElementById("chatwoot-sdk")) return;
    const B = "https://saas-chatwoot.ucpvkj.easypanel.host";
    (window as any).chatwootSettings = {
      position: "right",
      type: "expanded_bubble", // mostra a bolha com a saudação
      launcherTitle: "Fale com a gente",
      showPopoutButton: true, // abrir em janela separada
      darkMode: "auto", // acompanha o tema do usuário
      locale: "pt_BR",
    };
    const g = document.createElement("script");
    g.id = "chatwoot-sdk";
    g.src = B + "/packs/js/sdk.js";
    g.async = true;
    g.defer = true;
    g.onload = () => (window as any).chatwootSDK?.run({ websiteToken: "REzXRSuuJsWkmKMxAXScPLfj", baseUrl: B });
    document.body.appendChild(g);
  }, []);
  return null;
}
