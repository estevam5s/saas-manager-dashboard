"use client";

import Link from "next/link";
import { Boxes, Globe, AtSign, Send, MessageCircle, Share2 } from "lucide-react";

// Footer no estilo do Footer.png (Brevo): marca + redes no topo, colunas de links,
// divisória, e linha inferior com legais + copyright.
const COLS: { title: string; links: { label: string; href: string }[] }[] = [
  {
    title: "PRODUTOS",
    links: [
      { label: "Todos os SaaS", href: "#catalogo" },
      { label: "Mais populares", href: "#catalogo" },
      { label: "Lançamentos", href: "#catalogo" },
      { label: "Em breve", href: "#em-breve" },
      { label: "Categorias", href: "#catalogo" },
    ],
  },
  {
    title: "COMEÇAR",
    links: [
      { label: "Consultor com IA", href: "#consultor-ia" },
      { label: "Comparar produtos", href: "#catalogo" },
      { label: "Testar ao vivo", href: "#catalogo" },
      { label: "Planos e preços", href: "#catalogo" },
    ],
  },
  {
    title: "RECURSOS",
    links: [
      { label: "Central de ajuda", href: "#" },
      { label: "Status dos sistemas", href: "#" },
      { label: "Blog", href: "#" },
      { label: "Documentação", href: "#" },
    ],
  },
  {
    title: "PARCEIROS",
    links: [
      { label: "Programa de afiliados", href: "#" },
      { label: "Seja um parceiro", href: "#" },
      { label: "Integrações", href: "#" },
      { label: "Indique e ganhe", href: "#" },
    ],
  },
  {
    title: "A EMPRESA",
    links: [
      { label: "Sobre nós", href: "#" },
      { label: "Contato", href: "#" },
      { label: "Trabalhe conosco", href: "#" },
      { label: "Imprensa", href: "#" },
    ],
  },
];

const SOCIAL = [
  { Icon: AtSign, href: "#", label: "X" },
  { Icon: Share2, href: "#", label: "LinkedIn" },
  { Icon: MessageCircle, href: "#", label: "Instagram" },
  { Icon: Send, href: "#", label: "Telegram" },
  { Icon: Globe, href: "#", label: "Site" },
];

export function VitrineFooter() {
  const year = new Date().getFullYear();
  return (
    <footer className="border-t bg-background">
      <div className="mx-auto max-w-7xl px-6 py-14">
        {/* topo: marca + redes */}
        <div className="flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
          <Link href="/vitrine" className="flex items-center gap-2 text-xl font-bold">
            <span className="bg-primary/15 text-primary inline-flex size-8 items-center justify-center rounded-lg">
              <Boxes className="size-5" />
            </span>
            Vitrine SaaS
          </Link>
          <div className="flex items-center gap-2">
            {SOCIAL.map(({ Icon, href, label }) => (
              <a
                key={label}
                href={href}
                aria-label={label}
                className="text-muted-foreground hover:bg-muted hover:text-foreground inline-flex size-9 items-center justify-center rounded-lg border transition-colors"
              >
                <Icon className="size-4" />
              </a>
            ))}
          </div>
        </div>

        {/* colunas de links */}
        <div className="mt-12 grid grid-cols-2 gap-8 sm:grid-cols-3 lg:grid-cols-5">
          {COLS.map((col) => (
            <div key={col.title}>
              <p className="text-foreground text-sm font-semibold">{col.title}</p>
              <ul className="mt-4 space-y-3">
                {col.links.map((l) => (
                  <li key={l.label}>
                    <a href={l.href} className="text-muted-foreground hover:text-foreground text-sm transition-colors">
                      {l.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="my-10 h-px bg-border" />

        {/* linha inferior */}
        <div className="flex flex-col items-start justify-between gap-4 text-sm text-muted-foreground sm:flex-row sm:items-center">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            <a href="#" className="hover:text-foreground">Cookies</a>
            <a href="#" className="hover:text-foreground">Política de privacidade</a>
            <a href="#" className="hover:text-foreground">Termos e Condições</a>
            <a href="#" className="hover:text-foreground">Aviso legal</a>
          </div>
          <p>© Vitrine SaaS {year}. Todos os direitos reservados.</p>
        </div>
      </div>
    </footer>
  );
}
