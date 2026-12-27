"use client";

import * as React from "react";

import Link from "next/link";

import { Moon, SunMedium } from "lucide-react";

import { LinkCookies } from "@/components/cookie-consent";
import { LEGAL_LINKS } from "@/lib/legal-links";

function Tema() {
  const [escuro, setEscuro] = React.useState(false);
  React.useEffect(() => setEscuro(document.documentElement.classList.contains("dark")), []);
  // Grava no mesmo lugar que o ThemeBootScript lê.
  const trocar = () => {
    const novo = escuro ? "light" : "dark";
    const raiz = document.documentElement;
    raiz.classList.toggle("dark", !escuro);
    raiz.setAttribute("data-theme-mode", novo);
    raiz.style.colorScheme = novo;
    try {
      localStorage.setItem("theme_mode", novo);
      // biome-ignore lint/suspicious/noDocumentCookie: mesmo cookie do painel, sem API nova em todos os navegadores
      document.cookie = `theme_mode=${novo}; path=/; max-age=31536000; samesite=lax`;
    } catch {
      /* sem armazenamento: vale só nesta visita */
    }
    setEscuro(!escuro);
  };
  return (
    <button
      type="button"
      className="vt-b"
      onClick={trocar}
      aria-label={escuro ? "Usar tema claro" : "Usar tema escuro"}
    >
      {escuro ? <SunMedium /> : <Moon />}
    </button>
  );
}

export function Topo() {
  return (
    <header className="vt-cab">
      <div className="vt-larg">
        <Link href="/vitrine" className="vt-marca">
          {/* biome-ignore lint/performance/noImgElement: logo pequeno do próprio site */}
          <img src="/logo-icon.png" alt="" width={28} height={28} />
          <span>
            Saastra <small>Vitrine</small>
          </span>
        </Link>
        <nav aria-label="Principal">
          <Link href="/vitrine#catalogo">Sistemas</Link>
          <Link href="/vitrine#operacao">Operação</Link>
          <a href="https://www.estevamsouza.com.br" target="_blank" rel="noopener noreferrer">
            Quem faz
          </a>
        </nav>
        <Tema />
        <Link href="/auth/v1/login" className="vt-bt linha">
          Entrar
        </Link>
      </div>
    </header>
  );
}

export function Rodape() {
  return (
    <footer className="vt-rod">
      <div className="vt-larg">
        <p>
          Sistemas feitos por{" "}
          <a href="https://www.estevamsouza.com.br" target="_blank" rel="noopener noreferrer">
            Estevam Souza
          </a>
          . Estado, resposta e certificado vêm do monitor próprio; preços vêm da Stripe.
        </p>
        <nav aria-label="Documentos">
          {LEGAL_LINKS.map(([href, nome]) => (
            <Link key={href} href={href}>
              {nome}
            </Link>
          ))}
          <LinkCookies />
        </nav>
      </div>
    </footer>
  );
}
