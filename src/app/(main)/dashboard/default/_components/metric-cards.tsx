import { DollarSign, TrendingUp, Users, LineChart } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getAllSaasMetrics } from "@/lib/saas-metrics-server";
import { fmtBRL, fmtNum } from "@/lib/saas-metrics";

export const dynamic = "force-dynamic";

// Cards consolidados com dados REAIS da Stripe (MRR/ARR/clientes/LTV) de todos os SaaS.
export async function MetricCards() {
  const { totals } = await getAllSaasMetrics();

  const cards = [
    { icon: DollarSign, label: "MRR total", value: fmtBRL(totals.mrr), hint: `ARR ${fmtBRL(totals.arr)}`, badge: "Stripe ao vivo" },
    { icon: TrendingUp, label: "ARR total", value: fmtBRL(totals.arr), hint: "Receita recorrente anual", badge: "Projeção" },
    { icon: Users, label: "Clientes pagantes", value: fmtNum(totals.customers), hint: `${fmtNum(totals.trialing)} em trial`, badge: `${totals.payingProducts}/${totals.products} SaaS` },
    { icon: LineChart, label: "LTV médio", value: fmtBRL(totals.ltv), hint: `ARPU ${fmtBRL(totals.arpu)} · churn ${(totals.churnRate * 100).toFixed(1)}%`, badge: "Estimado" },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 *:data-[slot=card]:bg-linear-to-t *:data-[slot=card]:from-primary/5 *:data-[slot=card]:to-card *:data-[slot=card]:shadow-xs xl:grid-cols-4 dark:*:data-[slot=card]:bg-card">
      {cards.map((c) => (
        <Card key={c.label}>
          <CardHeader>
            <CardTitle>
              <div className="flex size-7 items-center justify-center rounded-lg border bg-muted text-muted-foreground">
                <c.icon className="size-4" />
              </div>
            </CardTitle>
            <CardDescription>{c.label}</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-1">
            <div className="flex flex-wrap items-center gap-2">
              <div className="font-medium text-3xl tabular-nums leading-none tracking-tight">{c.value}</div>
              <Badge variant="outline">
                <TrendingUp className="size-3" />
                {c.badge}
              </Badge>
            </div>
            <p className="text-muted-foreground text-sm">{c.hint}</p>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
