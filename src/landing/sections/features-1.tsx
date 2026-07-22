"use client";

import Image from "next/image";

import Badge from "@/landing/components/badge";
import Card from "@/landing/components/card";
import Carousel from "@/landing/components/carousel";
import SlideEffect from "@/landing/components/slide-effect";

const settings = {
  badge: {
    number: 1,
    text: "operação centralizada",
  },
  title: "Controle seu SaaS em minutos",
  description:
    "Organize clientes, planos, assinaturas, cobrança e métricas de produto em um painel pronto para acompanhar a rotina do seu negócio.",
  card_1: {
    title: "Visão unificada",
    content:
      "Veja receita recorrente, contas ativas, novos clientes, planos e status de cobrança sem alternar entre várias ferramentas.",
    carousel_images: [
      "https://cdn.simpleicons.org/stripe/635BFF",
      "https://cdn.simpleicons.org/supabase/3FCF8E",
      "https://cdn.simpleicons.org/vercel/000000",
      "https://cdn.simpleicons.org/nextdotjs/000000",
      "https://cdn.simpleicons.org/react/61DAFB",
      "https://cdn.simpleicons.org/typescript/3178C6",
      "https://cdn.simpleicons.org/tailwindcss/06B6D4",
      "https://cdn.simpleicons.org/telegram/26A5E4",
    ],
  },
  card_2: {
    title: "Migração simples",
    content:
      "Traga clientes, assinaturas e histórico financeiro de planilhas ou sistemas existentes para continuar a operação com mais controle.",
  },
  card_3: {
    title: "Gestão de planos",
    content:
      "Crie uma visão clara de planos, trials, upgrades, inadimplência e cancelamentos para agir antes que o crescimento trave.",
  },
  card_4: {
    title: "Dados seguros por padrão",
    content:
      "Estruture permissões, papéis e acessos por equipe para manter informações sensíveis de clientes e receita sob controle.",
    image: "https://framerusercontent.com/images/6jTglLZFhLYMIuOe7EC0QFeykU.png?scale-down-to=512",
  },
};

export default function Features1() {
  return (
    <div id="features" className="mx-auto space-y-6 text-center sm:space-y-7 md:space-y-8 lg:space-y-10">
      {/* Badge */}
      <SlideEffect>
        <Badge number={settings.badge.number} text={settings.badge.text} />
      </SlideEffect>

      {/* Title */}
      <SlideEffect>
        <h2 className="bg-gradient-to-b from-black to-black/60 bg-clip-text font-medium text-2xl text-transparent capitalize leading-none md:text-4xl lg:text-header">
          {settings.title}
        </h2>
      </SlideEffect>

      {/* Description */}
      <SlideEffect className="mx-auto w-full px-2 text-sm sm:px-10 md:max-w-3/4 md:px-0 lg:text-base">
        {settings.description}
      </SlideEffect>

      {/* Cards */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        {/* card 1 */}
        <SlideEffect direction="right" className="col-span-1 h-full lg:col-span-3" isSpring={false}>
          <Card>
            <h3 className="font-medium text-black text-xl md:text-title">{settings.card_1.title}</h3>
            <p className="mb-4">{settings.card_1.content}</p>
            <Carousel images={settings.card_1.carousel_images} />
          </Card>
        </SlideEffect>

        {/* card 2 */}
        <SlideEffect direction="left" duration={1.3} className="col-span-1 h-full lg:col-span-2" isSpring={false}>
          <Card>
            <h3 className="font-medium text-black text-xl md:text-title">{settings.card_2.title}</h3>
            <p>{settings.card_2.content}</p>
          </Card>
        </SlideEffect>

        {/* card 3 */}
        <SlideEffect direction="right" duration={1} className="col-span-1 h-full lg:col-span-2" isSpring={false}>
          <Card>
            <h3 className="font-medium text-black text-xl md:text-title">{settings.card_3.title}</h3>
            <p>{settings.card_3.content}</p>
          </Card>
        </SlideEffect>

        {/* card 4 */}
        <SlideEffect direction="left" className="col-span-1 h-full lg:col-span-3" isSpring={false}>
          <Card className="flex flex-col items-center justify-center lg:flex-row">
            <div className="space-y-3 md:space-y-5">
              <h3 className="font-medium text-black text-xl md:text-title">{settings.card_4.title}</h3>
              <p>{settings.card_4.content}</p>
            </div>

            <Image
              className="mx-auto my-auto w-32"
              src={settings.card_4.image}
              alt={settings.card_4.title}
              width={512}
              height={512}
            />
          </Card>
        </SlideEffect>
      </div>
    </div>
  );
}
