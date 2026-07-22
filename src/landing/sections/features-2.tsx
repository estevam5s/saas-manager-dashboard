"use client";

import Image from "next/image";

import Badge from "@/landing/components/badge";
import Card from "@/landing/components/card";
import FadeEffect from "@/landing/components/fade-effect";
import SlideEffect from "@/landing/components/slide-effect";

const settings = {
  badge: {
    number: 2,
    text: "indicadores acionáveis",
  },
  title: "Decida com métricas claras",
  description:
    "Acesse os números que importam para produto, vendas e sucesso do cliente sem montar relatórios manuais.",
  card_1: {
    title: "Acompanhe o que importa",
    content:
      "Monitore MRR, clientes novos, contas ativas, status de cobrança, upgrades, trials e cancelamentos em tempo real.",
    image: "https://framerusercontent.com/images/X87jAlbYbJ0hdTyTZ6QIMoQoOo.svg",
  },
  card_2: {
    title: "Filtre com um clique",
    content:
      "Explore métricas por plano, segmento, período, status de assinatura e origem de aquisição para encontrar oportunidades rapidamente.",
    image: "https://framerusercontent.com/images/A718dQKmWnJEhhnu0SJfCGxzDM.svg",
  },
};

export default function Features2() {
  return (
    <div className="mx-auto space-y-6 text-center sm:space-y-7 md:space-y-8 lg:space-y-10">
      {/* Badge */}
      <SlideEffect>
        <Badge number={settings.badge.number} text={settings.badge.text} />
      </SlideEffect>

      {/* Title */}
      <SlideEffect>
        <h2 className="bg-gradient-to-b from-black to-black/60 bg-clip-text font-medium text-2xl text-transparent capitalize leading-normal md:text-4xl lg:text-header">
          {settings.title}
        </h2>
      </SlideEffect>

      {/* Description */}
      <SlideEffect className="mx-auto w-full px-2 text-sm sm:px-10 md:max-w-3/4 md:px-0 lg:text-base">
        {settings.description}
      </SlideEffect>

      {/* Cards */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* card 1 */}
        <SlideEffect direction="right" className="col-span-1 h-full" isSpring={false}>
          <Card>
            <h3 className="font-medium text-black text-xl md:text-title">{settings.card_1.title}</h3>
            <p className="mb-4">{settings.card_1.content}</p>
            <Image src={settings.card_1.image} alt={settings.card_1.title} width={512} height={512} />
          </Card>
        </SlideEffect>

        {/* card 2 */}
        <SlideEffect direction="left" duration={1.3} className="col-span-1 h-full" isSpring={false}>
          <Card>
            <h3 className="font-medium text-black text-xl md:text-title">{settings.card_2.title}</h3>
            <p>{settings.card_2.content}</p>
            <div className="relative">
              <Image src={settings.card_2.image} alt={settings.card_1.title} width={512} height={512} />
              <FadeEffect color="secondary" />
            </div>
          </Card>
        </SlideEffect>
      </div>
    </div>
  );
}
