"use client";

import { motion } from "motion/react";

import { TestimonialsColumn, type Testimonial } from "@/landing/components/testimonials-columns";

const testimonials: Testimonial[] = [
  { text: "Centralizei o MRR e os clientes dos meus 4 SaaS num lugar só. Economizo horas toda semana.", image: "https://randomuser.me/api/portraits/women/1.jpg", name: "Bruna Patton", role: "Fundadora" },
  { text: "A integração com a Stripe e os webhooks funcionaram de primeira. Vejo receita e churn em tempo real.", image: "https://randomuser.me/api/portraits/men/2.jpg", name: "Bilal Ahmed", role: "CTO" },
  { text: "O painel de financeiro consolidado me deu clareza total sobre lucro por produto.", image: "https://randomuser.me/api/portraits/women/3.jpg", name: "Sara Malik", role: "Head de Operações" },
  { text: "Gerenciar planos e assinaturas ficou trivial. O gating por plano evita dor de cabeça.", image: "https://randomuser.me/api/portraits/men/4.jpg", name: "Omar Raza", role: "CEO" },
  { text: "As métricas de storage de cada Supabase num só lugar são exatamente o que eu precisava.", image: "https://randomuser.me/api/portraits/women/5.jpg", name: "Zaina Hussain", role: "Gerente de Produto" },
  { text: "Implementação suave; o time aprendeu rápido com a interface limpa.", image: "https://randomuser.me/api/portraits/women/6.jpg", name: "Alana Khan", role: "Analista de Negócios" },
  { text: "O bot do Telegram me dá as métricas no celular sem abrir o painel. Sensacional.", image: "https://randomuser.me/api/portraits/men/7.jpg", name: "Farhan Siddiqui", role: "Diretor de Marketing" },
  { text: "Faturas, ofertas e incidentes num lugar só — a operação ficou muito mais organizada.", image: "https://randomuser.me/api/portraits/women/8.jpg", name: "Sana Sheikh", role: "Customer Success" },
  { text: "Migrei a gestão de todos os produtos para a Saastra e não volto atrás.", image: "https://randomuser.me/api/portraits/men/9.jpg", name: "Diego Lima", role: "Founder" },
];

const col1 = testimonials.slice(0, 3);
const col2 = testimonials.slice(3, 6);
const col3 = testimonials.slice(6, 9);

export default function Testimonials() {
  return (
    <section id="testimonials" className="flex flex-col items-center gap-10">
      <div className="space-y-2 text-center">
        <h2 className="font-medium text-3xl text-black tracking-tight md:text-4xl">Quem usa, recomenda</h2>
        <p className="mx-auto max-w-xl text-black/60 text-sm md:text-base">
          Fundadores e times que gerenciam vários SaaS com a Saastra.
        </p>
      </div>

      <motion.div
        initial={{ opacity: 0 }}
        whileInView={{ opacity: 1 }}
        viewport={{ once: true }}
        transition={{ duration: 0.6 }}
        className="relative flex max-h-[640px] justify-center gap-6 overflow-hidden [mask-image:linear-gradient(to_bottom,transparent,black_15%,black_85%,transparent)]"
      >
        <TestimonialsColumn testimonials={col1} duration={18} />
        <TestimonialsColumn testimonials={col2} duration={24} className="hidden md:block" />
        <TestimonialsColumn testimonials={col3} duration={20} className="hidden lg:block" />
      </motion.div>
    </section>
  );
}
