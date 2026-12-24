"use client";

import { useEffect, useState } from "react";

import Image from "next/image";
import Link from "next/link";

import { ArrowRight } from "lucide-react";

import FadeEffect from "@/landing/components/fade-effect";
import Navbar from "@/landing/components/navbar";
import SlideEffect from "@/landing/components/slide-effect";
import TextBlurEffect from "@/landing/components/text-blur-effect";
import { Button } from "@/landing/components/ui/button";
import { createClient } from "@/lib/supabase/client";

const settings = {
  headline: "Gerencie todos os seus SaaS em um só lugar",
  subheadline:
    "A Saastra centraliza clientes, assinaturas, MRR, ARR, cobrança, custos e métricas de crescimento de todos os seus produtos SaaS, com os dados da Stripe.",
  mainCTA: {
    content: "solicitar acesso",
    href: "mailto:contato@estevamsouza.com.br?subject=Acesso%20ao%20SaaS%20Manager",
  },
  secondaryCTA: {
    content: "ver planos",
    href: "#pricing",
  },
  illustration: "/banner.png",
};

export default function Hero() {
  const [saasCount, setSaasCount] = useState<number | null>(null);

  useEffect(() => {
    createClient()
      .from("saas_products")
      .select("id", { count: "exact", head: true })
      .neq("status", "arquivado")
      .then(({ count }) => setSaasCount(count ?? null));
  }, []);

  return (
    <div className="relative z-50 space-y-12 md:space-y-20 lg:space-y-28">
      <Navbar />

      <section className="flex flex-col items-center gap-8 text-center lg:gap-11">
        {/* Headline */}
        <h1 className="text-balance pb-2 font-medium text-4xl text-black leading-[1.1] tracking-tight md:text-6xl lg:text-hero xl:max-w-4xl">
          <TextBlurEffect className="bg-gradient-to-b from-black to-black/60 bg-clip-text pb-2 text-transparent">
            {settings.headline}
          </TextBlurEffect>
        </h1>

        {/* Sub-headline */}
        <SlideEffect delay={0} className="mx-auto px-6 text-sm sm:px-10 md:max-w-3/4 md:px-0 lg:text-base">
          {settings.subheadline}
        </SlideEffect>

        {/* CTA */}
        <SlideEffect className="flex w-full flex-col items-center justify-center gap-8 md:w-fit md:gap-5">
          {/* Buttons */}
          <div className="mt-1 flex w-full flex-col items-center justify-center gap-3 md:flex-row md:gap-4">
            <Link href={settings.mainCTA.href} className="w-full">
              <Button size="lg" className="hidden w-full capitalize lg:flex">
                {settings.mainCTA.content}
                <ArrowRight />
              </Button>

              <Button size="default" className="flex w-full capitalize lg:hidden">
                {settings.mainCTA.content}
                <ArrowRight />
              </Button>
            </Link>

            <Link href={settings.secondaryCTA.href} className="w-full">
              <Button size="lg" className="hidden w-full capitalize lg:flex" variant="secondary">
                {settings.secondaryCTA.content}
              </Button>

              <Button size="default" className="flex w-full capitalize lg:hidden" variant="secondary">
                {settings.secondaryCTA.content}
              </Button>
            </Link>
          </div>

          <span className="text-xs">
            {saasCount ? `Hoje a Saastra acompanha ${saasCount} produtos SaaS.` : "Gestão de produtos SaaS"}
          </span>
        </SlideEffect>

        {/* Illustration com efeito InkReveal (revela ao passar o mouse) */}
        <SlideEffect className="relative overflow-hidden rounded-xl" isSpring={false} duration={1.3}>
          <Image
            src={settings.illustration}
            alt="Painel da Saastra com dados de exemplo"
            width={1920}
            height={1080}
            priority
            loading="eager"
          />
          <FadeEffect />
        </SlideEffect>
        <p className="-mt-4 text-black/50 text-xs">Tela com dados de exemplo.</p>
      </section>
    </div>
  );
}
