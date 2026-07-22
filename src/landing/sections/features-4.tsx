"use client";

import Link from "next/link";

import Badge from "@/landing/components/badge";
import Card from "@/landing/components/card";
import SlideEffect from "@/landing/components/slide-effect";
import Spinner from "@/landing/components/spinner";
import TextRevealEffect from "@/landing/components/text-reveal-effect";
import { Button } from "@/landing/components/ui/button";

const settings = {
  badge: {
    number: 4,
    text: "times alinhados",
  },
  title: "Dê contexto para todo o time",
  description: "Produto, vendas, financeiro e sucesso do cliente trabalham com a mesma visão da operação SaaS.",
  card_1: {
    title: "Gerencie equipes e produtos",
    content:
      "Convide membros da equipe, defina papéis e dê acesso aos dashboards certos para cada área acompanhar clientes, planos e receita.",
    CTA: {
      content: "Abrir dashboard",
      href: "/dashboard/default",
    },
    labels: ["billing", "produto", "vendas", "sucesso", "financeiro", "suporte", "operações"],
    avatars: [
      "https://avatar.iran.liara.run/public/38",
      "https://avatar.iran.liara.run/public/40",
      "https://avatar.iran.liara.run/public/22",
      "https://avatar.iran.liara.run/public/6",
      "https://avatar.iran.liara.run/public/12",
      "https://avatar.iran.liara.run/public/37",
      "https://avatar.iran.liara.run/public/35",
    ],
  },
  card_2: {
    title: "Receba relatórios automáticos",
    content:
      "Envie resumos de crescimento, cobrança e atividade para líderes e squads sem depender de relatórios manuais.",
  },
  card_3: {
    title: "Compartilhe painéis com segurança",
    content:
      "Compartilhe visões específicas com parceiros, investidores ou áreas internas usando permissões e links controlados.",
  },
};

export default function Features4() {
  return (
    <div className="mx-auto space-y-6 text-center sm:space-y-7 md:space-y-8 lg:space-y-10">
      {/* Badge */}
      <SlideEffect>
        <Badge number={settings.badge.number} text={settings.badge.text} />
      </SlideEffect>

      {/* Title */}
      <TextRevealEffect className="bg-gradient-to-b from-black to-black/60 bg-clip-text font-medium text-2xl text-transparent leading-normal md:text-4xl lg:text-header">
        {settings.title}
      </TextRevealEffect>

      {/* Description */}
      <SlideEffect className="mx-auto w-full px-2 text-sm sm:px-10 md:max-w-3/4 md:px-0 lg:text-base">
        {settings.description}
      </SlideEffect>

      {/* Cards */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* card 1 */}
        <SlideEffect direction="top" className="h-full grid-cols-1 lg:col-span-2" isSpring={false}>
          <Card className="flex flex-col items-center justify-center lg:flex-row">
            <div className="flex-1 space-y-3 md:space-y-5">
              <h3 className="font-medium text-black text-xl md:text-title">{settings.card_1.title}</h3>
              <p className="mb-8 lg:mb-16">{settings.card_1.content}</p>
              <Link href={settings.card_1.CTA.href}>
                <Button className="bg-accent">{settings.card_1.CTA.content}</Button>
              </Link>
            </div>

            <Spinner labels={settings.card_1.labels} avatars={settings.card_1.avatars} />
          </Card>
        </SlideEffect>

        {/* card 2 */}
        <SlideEffect direction="right" className="col-span-1 h-full" isSpring={false}>
          <Card>
            <h3 className="font-medium text-black text-xl md:text-title">{settings.card_2.title}</h3>
            <p>{settings.card_2.content}</p>
          </Card>
        </SlideEffect>

        {/* card 3 */}
        <SlideEffect direction="left" delay={0.2} className="col-span-1 h-full" isSpring={false}>
          <Card>
            <h3 className="font-medium text-black text-xl md:text-title">{settings.card_3.title}</h3>
            <p>{settings.card_3.content}</p>
          </Card>
        </SlideEffect>
      </div>
    </div>
  );
}
