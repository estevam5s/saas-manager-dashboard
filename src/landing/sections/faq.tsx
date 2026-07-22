"use client";

import SlideEffect from "@/landing/components/slide-effect";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/landing/components/ui/accordion";

const settings = {
  title: "Perguntas frequentes",
  faqs: [
    {
      question: "O que consigo gerenciar no painel?",
      answer:
        "Você acompanha clientes, planos, assinaturas, cobrança, receita recorrente, crescimento, churn e atividade de uso em um único ambiente.",
    },
    {
      question: "O dashboard serve para produtos SaaS em fase inicial?",
      answer:
        "Sim. A estrutura foi pensada para acompanhar desde os primeiros clientes até operações com múltiplos planos, times e segmentos.",
    },
    {
      question: "Posso acompanhar métricas financeiras e de produto juntas?",
      answer:
        "Sim. O painel combina indicadores de receita, contas ativas, aquisição, retenção e uso para facilitar decisões de produto e negócio.",
    },
    {
      question: "É possível adaptar os dados para o meu SaaS?",
      answer:
        "Sim. Os componentes podem ser conectados à sua API, banco de dados ou ferramenta de cobrança para refletir sua operação real.",
    },
  ],
};

export default function FAQ() {
  return (
    <div id="faq" className="mx-auto space-y-6 text-center sm:space-y-7 md:space-y-8 lg:space-y-10">
      {/* Title */}
      <SlideEffect>
        <h2 className="bg-gradient-to-b from-black to-black/60 bg-clip-text font-medium text-2xl text-transparent capitalize leading-normale md:text-4xl lg:text-header">
          {settings.title}
        </h2>
      </SlideEffect>

      {/* Accordion */}
      <SlideEffect>
        <Accordion type="single" collapsible className="mx-auto max-w-2xl text-base text-black">
          {settings.faqs.map((faq, index) => (
            <AccordionItem key={index} value={`${index}-item`}>
              <AccordionTrigger>{faq.question}</AccordionTrigger>
              <AccordionContent>{faq.answer}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </SlideEffect>
    </div>
  );
}
