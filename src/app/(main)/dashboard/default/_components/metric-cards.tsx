import { DollarSign, LineChart, TrendingUp, Users } from "lucide-react";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { fmtBRL, fmtNum } from "@/lib/saas-metrics";
import { getAllSaasMetrics } from "@/lib/saas-metrics-server";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

// Cards consolidados com dados reais da Stripe (MRR/ARR/clientes/LTV) de todos os SaaS.
// O MRR é o "cartão de metal" do Sixpence; os outros usam as cores de dinheiro.
export async function MetricCards() {
  const { totals } = await getAllSaasMetrics();
  const pagantes = totals.products ? Math.round((totals.payingProducts / totals.products) * 100) : 0;

  const cards = [
    {
      icon: TrendingUp,
      label: "ARR total",
      value: fmtBRL(totals.arr),
      hint: "Receita recorrente anual",
      tag: "Projeção",
      cor: "var(--sx-saved)",
    },
    {
      icon: Users,
      label: "Clientes pagantes",
      value: fmtNum(totals.active),
      hint: `${fmtNum(totals.trialing)} em teste`,
      tag: `${totals.payingProducts}/${totals.products} SaaS`,
      cor: "var(--sx-in)",
    },
    {
      icon: LineChart,
      label: "LTV médio",
      value: fmtBRL(totals.ltv),
      hint: `ARPU ${fmtBRL(totals.arpu)}, churn ${(totals.churnRate * 100).toFixed(1)}%`,
      tag: "Estimado",
      cor: "var(--sx-extra)",
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-[1.35fr_1fr_1fr_1fr]">
      <Card className="sxp-metal ring-0 md:col-span-2 xl:col-span-1">
        <CardHeader>
          <CardDescription className="flex items-center gap-2 text-[color:var(--sx-on-metal)]/75">
            <DollarSign className="size-4" /> MRR total
          </CardDescription>
          <CardTitle className="sxp-figure text-4xl text-[color:var(--sx-on-metal)]! tabular-nums leading-none">
            {fmtBRL(totals.mrr)}
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <div className="flex items-center justify-between text-[color:var(--sx-on-metal)]/75 text-sm">
            <span>ARR {fmtBRL(totals.arr)}</span>
            <span className="inline-flex items-center gap-1.5">
              <span className="size-1.5 rounded-full bg-[var(--sx-in)]" /> Stripe, pelo Trilho
            </span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-[color:var(--sx-on-metal)]/15">
            <div
              data-slot="progress-indicator"
              className="h-full rounded-full bg-[var(--sx-in)]"
              style={{ width: `${pagantes}%` }}
            />
          </div>
          <p className="text-[color:var(--sx-on-metal)]/65 text-xs">{pagantes}% dos SaaS já têm clientes pagantes</p>
        </CardContent>
      </Card>

      {cards.map((c) => (
        <Card key={c.label}>
          <CardHeader>
            <CardDescription className="flex items-center gap-2">
              <span
                className="flex size-7 items-center justify-center rounded-full"
                style={{ background: `color-mix(in oklab, ${c.cor} 22%, transparent)` }}
              >
                <c.icon className="size-3.5 text-foreground" />
              </span>
              {c.label}
            </CardDescription>
            <CardTitle className={cn("sxp-figure text-3xl tabular-nums leading-none")}>{c.value}</CardTitle>
          </CardHeader>
          <CardContent className="flex items-center justify-between gap-2 text-sm">
            <span className="text-muted-foreground">{c.hint}</span>
            <span
              className="shrink-0 rounded-full px-2 py-0.5 font-medium text-xs"
              style={{ background: `color-mix(in oklab, ${c.cor} 18%, transparent)` }}
            >
              {c.tag}
            </span>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
