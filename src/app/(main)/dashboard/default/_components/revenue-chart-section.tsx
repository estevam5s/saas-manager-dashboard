import { getAllSaasMetrics } from "@/lib/saas-metrics-server";

import { RevenueChart } from "./revenue-chart";

export const dynamic = "force-dynamic";

// Alimenta o gráfico de receita com as métricas reais (Stripe) de cada SaaS.
export async function RevenueChartSection() {
  const { products, totals } = await getAllSaasMetrics();
  const byProduct = products
    .filter((p) => p.metrics.mrr > 0 || p.metrics.arr > 0 || p.hasKey)
    .slice(0, 10)
    .map((p) => ({ name: p.name, mrr: Math.round(p.metrics.mrr), arr: Math.round(p.metrics.arr) }));

  const byStatus = [
    { name: "Ativas", value: totals.active },
    { name: "Em trial", value: totals.trialing },
    { name: "Canceladas", value: totals.canceled },
  ].filter((s) => s.value > 0);

  return <RevenueChart byProduct={byProduct} byStatus={byStatus} />;
}
