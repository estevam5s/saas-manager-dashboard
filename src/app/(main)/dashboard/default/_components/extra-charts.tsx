import { createClient } from "@/lib/supabase/server";

import { type ChannelDatum, ExtraChartsView, type PlanDatum, type RevenueDatum } from "./extra-charts-view";

const PALETTE = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)"];

// Faixas de plano por preço mensal real do produto.
function priceTier(price: number): { key: string; order: number } {
  if (price < 30) return { key: "Entrada", order: 0 };
  if (price < 70) return { key: "Starter", order: 1 };
  if (price < 150) return { key: "Pro", order: 2 };
  return { key: "Enterprise", order: 3 };
}

// Classifica o referrer de uma visita num canal de aquisição.
function channelOf(referrer: string | null): string {
  const r = (referrer ?? "").toLowerCase();
  if (!r) return "Direto";
  if (/instagram|facebook|fb\.com|twitter|x\.com|t\.co|linkedin|tiktok|youtube|whatsapp/.test(r)) return "Social";
  if (/gclid|utm_medium=cpc|googleadservices|doubleclick|\/aclk/.test(r)) return "Anúncios";
  if (/google\.|bing\.|duckduckgo|search\.yahoo|yandex/.test(r)) return "Busca";
  return "Indicação";
}

export async function ExtraCharts() {
  const supabase = await createClient();

  const [{ data: products }, { data: visits }] = await Promise.all([
    supabase.from("saas_products").select("name, clients, monthly_price").neq("status", "arquivado"),
    supabase.from("visits").select("referrer").limit(5000),
  ]);

  const rows = products ?? [];

  // 1) Receita por produto (MRR estimado = clientes × preço mensal) — top 6 reais
  const revenueByProduct: RevenueDatum[] = rows
    .map((p) => ({
      product: p.name as string,
      receita: Math.round(Number(p.clients || 0) * Number(p.monthly_price || 0)),
    }))
    .filter((d) => d.receita > 0)
    .sort((a, b) => b.receita - a.receita)
    .slice(0, 6);
  const totalRevenue = revenueByProduct.reduce((s, d) => s + d.receita, 0);
  const revenueFooter =
    totalRevenue > 0
      ? `Top ${revenueByProduct.length} produtos somam R$ ${totalRevenue.toLocaleString("pt-BR")}/mês.`
      : "Atualize as métricas para ver a receita.";

  // 2) Distribuição de planos — clientes reais agrupados por faixa de preço
  const tierAgg = new Map<string, { clientes: number; order: number }>();
  for (const p of rows) {
    const clients = Number(p.clients || 0);
    if (clients <= 0) continue;
    const { key, order } = priceTier(Number(p.monthly_price || 0));
    const cur = tierAgg.get(key) ?? { clientes: 0, order };
    cur.clientes += clients;
    tierAgg.set(key, cur);
  }
  const planData: PlanDatum[] = Array.from(tierAgg.entries())
    .map(([plan, v]) => ({ plan, clientes: v.clientes, order: v.order }))
    .sort((a, b) => a.order - b.order)
    .map((d, i) => ({ plan: d.plan, clientes: d.clientes, fill: PALETTE[i % PALETTE.length] }));
  const totalClientes = planData.reduce((s, d) => s + d.clientes, 0);

  // 3) Tráfego por canal — visitas reais classificadas por origem
  const chAgg = new Map<string, number>();
  for (const v of visits ?? []) {
    const ch = channelOf((v as { referrer: string | null }).referrer);
    chAgg.set(ch, (chAgg.get(ch) ?? 0) + 1);
  }
  const channelData: ChannelDatum[] = Array.from(chAgg.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([canal, visitas], i) => ({ canal, visitas, fill: PALETTE[i % PALETTE.length] }));
  const totalVisitas = (visits ?? []).length;

  return (
    <ExtraChartsView
      revenueByProduct={revenueByProduct}
      planData={planData}
      channelData={channelData}
      totalClientes={totalClientes}
      totalVisitas={totalVisitas}
      revenueFooter={revenueFooter}
    />
  );
}
