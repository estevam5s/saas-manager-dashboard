"use client";

import Link from "next/link";

import { IconBrandFacebook, IconBrandGithub, IconBrandInstagram, IconBrandYoutube } from "@tabler/icons-react";
import { ArrowUp } from "lucide-react";

import Logo from "@/landing/components/logo";

const columns = [
  {
    title: "Produto",
    links: [
      { title: "Recursos", href: "#features" },
      { title: "Planos", href: "#pricing" },
      { title: "Depoimentos", href: "#testimonials" },
      { title: "FAQ", href: "#faq" },
    ],
  },
  {
    title: "Empresa",
    links: [
      { title: "Sobre", href: "/" },
      { title: "Contato", href: "/dashboard/contact" },
      { title: "Entrar", href: "/auth/v1/login" },
      { title: "Entrar", href: "/auth/v1/login" },
    ],
  },
  {
    title: "Legal",
    links: [
      { title: "Termos", href: "/" },
      { title: "Privacidade", href: "/" },
      { title: "Cookies", href: "/" },
    ],
  },
];

const socialMedia = [
  { title: "Instagram", icon: IconBrandInstagram, href: "https://instagram.com" },
  { title: "Github", icon: IconBrandGithub, href: "https://github.com/estevam5s" },
  { title: "Facebook", icon: IconBrandFacebook, href: "https://facebook.com" },
  { title: "Youtube", icon: IconBrandYoutube, href: "https://youtube.com" },
];

function scrollTop() {
  window.scroll({ top: 0, behavior: "smooth" });
}

export default function Footer() {
  return (
    <footer className="flex w-full flex-col gap-10 border-black/10 border-t pt-12 pb-8 text-sm">
      {/* Pill de scroll-to-top (assinatura do footer.md) */}
      <div className="flex justify-center">
        <button
          type="button"
          onClick={scrollTop}
          aria-label="Voltar ao topo"
          className="flex items-center gap-2 rounded-full border border-dotted border-black/30 px-4 py-2 text-black/70 transition-colors hover:bg-black hover:text-white"
        >
          <ArrowUp className="h-4 w-4" /> Voltar ao topo
        </button>
      </div>

      {/* Brand + colunas */}
      <div className="grid grid-cols-1 gap-8 md:grid-cols-[1.5fr_1fr_1fr_1fr]">
        <div className="flex flex-col gap-3">
          <Logo />
          <p className="max-w-xs text-black/60">
            Gerencie clientes, assinaturas, receita e métricas de todos os seus SaaS em um só lugar.
          </p>
          <div className="mt-2 flex items-center gap-4">
            {socialMedia.map((s) => (
              <Link
                key={s.title}
                href={s.href}
                title={s.title}
                target="_blank"
                rel="noopener noreferrer"
                className="text-black/50 transition-colors hover:text-black"
              >
                <s.icon className="h-5 w-5" />
              </Link>
            ))}
          </div>
        </div>

        {columns.map((col) => (
          <div key={col.title} className="flex flex-col gap-3">
            <div className="font-semibold text-black">{col.title}</div>
            <ul className="flex flex-col gap-2">
              {col.links.map((l) => (
                <li key={l.title}>
                  <Link href={l.href} className="text-black/60 transition-colors hover:text-black">
                    {l.title}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div className="flex flex-col items-center justify-between gap-3 border-black/10 border-t pt-6 text-black/50 md:flex-row">
        <p>© {new Date().getFullYear()} Saastra. Todos os direitos reservados.</p>
        <p>Feito com 💚 para quem opera SaaS.</p>
      </div>
    </footer>
  );
}
