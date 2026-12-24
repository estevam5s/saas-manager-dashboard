"use client";

import { useRef, useState } from "react";

import Link from "next/link";

import NumberFlow from "@number-flow/react";
import confetti from "canvas-confetti";
import { Check, Star } from "lucide-react";
import { motion } from "motion/react";

import { Button } from "@/landing/components/ui/button";

const plans = [
  {
    name: "Essencial",
    monthly: 49,
    yearly: 479,
    description: "Para quem está começando a gerenciar seus SaaS.",
    features: [
      "Até 3 produtos SaaS",
      "Clientes e assinaturas",
      "Métricas de MRR",
      "Status de cobrança",
      "Exportação CSV",
    ],
    popular: false,
  },
  {
    name: "Crescimento",
    monthly: 149,
    yearly: 1439,
    description: "Para escalar com automação e segmentação.",
    features: [
      "Produtos ilimitados",
      "Funis de ativação",
      "Segmentação por plano",
      "Papéis e permissões",
      "Indicadores de churn",
      "Suporte prioritário",
    ],
    popular: true,
  },
  {
    name: "Enterprise",
    monthly: 499,
    yearly: 4799,
    description: "Governança e integrações sob medida.",
    features: [
      "Integrações sob demanda",
      "SSO e auditoria",
      "Acesso a dados brutos",
      "Onboarding assistido",
      "Treinamento da equipe",
      "SLA dedicado",
    ],
    popular: false,
  },
];

export default function Pricing() {
  const [yearly, setYearly] = useState(false);
  const switchRef = useRef<HTMLButtonElement>(null);

  const toggle = (toYearly: boolean) => {
    setYearly(toYearly);
    if (toYearly && switchRef.current) {
      const rect = switchRef.current.getBoundingClientRect();
      const x = (rect.left + rect.width / 2) / window.innerWidth;
      const y = (rect.top + rect.height / 2) / window.innerHeight;
      confetti({
        particleCount: 70,
        spread: 70,
        origin: { x, y },
        colors: ["#16a34a", "#0d9488", "#22c55e", "#000000"],
        disableForReducedMotion: true,
      });
    }
  };

  return (
    <section id="pricing" className="flex flex-col items-center gap-10 py-4">
      <div className="space-y-2 text-center">
        <h2 className="font-medium text-3xl text-black tracking-tight md:text-4xl">Planos simples e transparentes</h2>
        <p className="mx-auto max-w-xl text-black/60 text-sm md:text-base">
          Escolha o plano ideal para acompanhar produtos, clientes, assinaturas e receita conforme seu SaaS cresce.
        </p>
      </div>

      {/* Toggle */}
      <div className="inline-flex items-center gap-1 rounded-full border bg-white p-1">
        <button
          type="button"
          ref={switchRef}
          onClick={() => toggle(false)}
          className={`rounded-full px-5 py-2 text-sm font-medium transition-all ${!yearly ? "bg-black text-white" : "text-black/60"}`}
        >
          Mensal
        </button>
        <button
          type="button"
          onClick={() => toggle(true)}
          className={`rounded-full px-5 py-2 text-sm font-medium transition-all ${yearly ? "bg-black text-white" : "text-black/60"}`}
        >
          Anual <span className="text-green-600">−20%</span>
        </button>
      </div>

      <div className="grid w-full grid-cols-1 gap-6 md:grid-cols-3">
        {plans.map((plan, i) => (
          <motion.div
            key={plan.name}
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.4, delay: i * 0.08 }}
            className={`relative flex flex-col gap-6 rounded-2xl border bg-white p-6 ${
              plan.popular ? "scale-[1.03] border-green-500 shadow-xl ring-1 ring-green-500/30" : "border-black/10"
            }`}
          >
            {plan.popular && (
              <div className="absolute -top-3 left-1/2 flex -translate-x-1/2 items-center gap-1 rounded-full bg-green-600 px-3 py-1 text-white text-xs font-semibold">
                <Star className="size-3 fill-white" /> Popular
              </div>
            )}
            <div className="space-y-1">
              <div className="font-semibold text-black text-lg">{plan.name}</div>
              <p className="text-black/60 text-sm">{plan.description}</p>
            </div>
            <div className="flex items-end gap-1">
              <span className="font-bold text-4xl text-black tabular-nums">
                R$ <NumberFlow value={yearly ? plan.yearly : plan.monthly} />
              </span>
              <span className="mb-1 text-black/50 text-sm">{yearly ? "/ano" : "/mês"}</span>
            </div>
            <Link href="mailto:contato@estevamsouza.com.br?subject=Acesso%20ao%20SaaS%20Manager" className="w-full">
              <Button className="w-full" variant={plan.popular ? "default" : "secondary"}>
                Solicitar acesso
              </Button>
            </Link>
            <ul className="flex flex-col gap-2.5">
              {plan.features.map((f) => (
                <li key={f} className="flex items-start gap-2 text-black/80 text-sm">
                  <Check className="mt-0.5 size-4 shrink-0 text-green-600" />
                  {f}
                </li>
              ))}
            </ul>
          </motion.div>
        ))}
      </div>
    </section>
  );
}
