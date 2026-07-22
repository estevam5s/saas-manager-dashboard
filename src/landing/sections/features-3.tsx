"use client";

import Image from "next/image";

import Badge from "@/landing/components/badge";
import Card from "@/landing/components/card";
import SlideEffect from "@/landing/components/slide-effect";

const settings = {
  badge: {
    number: 3,
    text: "análise avançada",
  },
  title: "Entenda cada etapa da jornada",
  description:
    "Vá além dos totais e entenda aquisição, ativação, retenção, expansão e risco de churn por cliente ou segmento.",
  card_1: {
    title: "Analise funis",
    content: "Visualize a jornada do trial ao pagamento e descubra onde usuários deixam de avançar.",
    image: "https://framerusercontent.com/images/3FWbibttHBsnge8Td2JRVbNo.svg",
  },
  card_2: {
    title: "Explore clientes",
    content: "Consulte histórico, plano, status de cobrança e atividade recente para agir com contexto.",
    image: "https://framerusercontent.com/images/eaFbEnL3er77EwtTIiUEMgYTLnQ.svg",
  },
  card_3: {
    title: "Segmente contas",
    content: "Compare clientes por plano, porte, canal, status e comportamento para priorizar ações de crescimento.",
    image: "https://framerusercontent.com/images/82g4S0XdXlaUWPtoLMLmaJhP1yc.svg",
  },
};

export default function Features3() {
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
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* card 1 */}
        <SlideEffect direction="top" className="col-span-1 h-full" isSpring={false}>
          <Card>
            <h3 className="font-medium text-black text-xl md:text-title">{settings.card_1.title}</h3>
            <p className="mb-4">{settings.card_1.content}</p>
            <Image src={settings.card_1.image} alt={settings.card_1.title} width={512} height={512} />
          </Card>
        </SlideEffect>

        {/* card 2 */}
        <SlideEffect direction="top" delay={0.2} className="col-span-1 h-full" isSpring={false}>
          <Card>
            <h3 className="font-medium text-black text-xl md:text-title">{settings.card_2.title}</h3>
            <p>{settings.card_2.content}</p>
            <Image src={settings.card_2.image} alt={settings.card_1.title} width={512} height={512} />
          </Card>
        </SlideEffect>

        {/* card 3 */}
        <SlideEffect direction="top" delay={0.3} className="col-span-1 h-full" isSpring={false}>
          <Card>
            <h3 className="font-medium text-black text-xl md:text-title">{settings.card_3.title}</h3>
            <p>{settings.card_3.content}</p>
            <Image src={settings.card_3.image} alt={settings.card_1.title} width={512} height={512} />
          </Card>
        </SlideEffect>
      </div>
    </div>
  );
}
