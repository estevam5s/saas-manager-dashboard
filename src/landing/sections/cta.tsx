"use client";

import Link from "next/link";

import SlideEffect from "@/landing/components/slide-effect";
import { Button } from "@/landing/components/ui/button";

const settings = {
  title: "Comece a gerenciar seus SaaS hoje.",
  description:
    "Peça seu acesso à Saastra e acompanhe receita recorrente, assinaturas, planos, clientes e indicadores de operação em tempo real.",
  CTA: {
    content: "Solicitar acesso",
    href: "mailto:contato@estevamsouza.com.br?subject=Acesso%20ao%20SaaS%20Manager",
  },
};

export default function CTA() {
  return (
    <SlideEffect
      isSpring={false}
      className="mx-auto flex flex-col items-center justify-center space-y-6 rounded-2xl bg-secondary p-8 text-center sm:space-y-7 md:space-y-8 md:p-16 lg:space-y-10"
    >
      {/* Title */}
      <h2 className="bg-gradient-to-b from-black to-black/60 bg-clip-text font-medium text-2xl text-transparent capitalize leading-normal md:text-4xl lg:text-header">
        {settings.title}
      </h2>

      {/* Description */}
      <p className="mx-auto w-full max-w-full px-0 text-sm sm:px-10 md:max-w-3/4 md:px-0 lg:text-base">
        {settings.description}
      </p>

      {/* CTA */}
      <Link href={settings.CTA.href}>
        <Button className="w-full" size="lg">
          {settings.CTA.content}
        </Button>
      </Link>
    </SlideEffect>
  );
}
