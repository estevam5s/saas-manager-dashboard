// biome-ignore lint/correctness/noUndeclaredDependencies: "server-only" vem junto com o Next
import "server-only";

import { cache } from "react";

import { unstable_cache } from "next/cache";

import type { SaasMetrics } from "@/lib/saas-metrics";
import { createAdminClient } from "@/lib/supabase/server";

export type ProductMetrics = {
  id: string;
  slug: string;
  name: string;
  status: string;
  app: string | null;
  hasKey: boolean;
  metrics: SaasMetrics;
  planos: Plano[];
  cadastrados: number;
  recebido: number;
  lidoEm: string | null;
};

type Plano = { nome: string; mensal?: number; anual?: number; vitalicio?: number };
type Stripe = {
  conta: string;
  clientes: number;
  ativas: number;
  teste: number;
  atrasadas?: number;
  canceladas?: number;
  mrr: number;
  recebido: number;
  lido_em: string | null;
};

/** Números da Stripe já lidos pelo Trilho (sincronia/). O painel não usa mais chave da Stripe para isto. */
function daStripe(s: Stripe | null | undefined): SaasMetrics {
  if (!s) return { ...EMPTY_METRICS };
  const customers = s.ativas + s.teste;
  const canceled = s.canceladas ?? 0;
  const churnRate = s.ativas + canceled ? canceled / (s.ativas + canceled) : 0;
  const arpu = s.ativas ? s.mrr / s.ativas : 0;
  return {
    ...EMPTY_METRICS,
    mrr: s.mrr,
    arr: s.mrr * 12,
    active: s.ativas,
    trialing: s.teste,
    pastDue: s.atrasadas ?? 0,
    canceled,
    customers,
    arpu,
    churnRate,
    ltv: arpu / Math.max(churnRate, 0.05),
  };
}

// Métricas de todos os SaaS, do que o Trilho leu na Stripe.
async function computeAllSaasMetrics(): Promise<{
  products: ProductMetrics[];
  totals: SaasMetrics & { products: number; payingProducts: number };
}> {
  const admin = createAdminClient();
  const { data: products } = await admin
    .from("saas_products")
    .select("id,slug,name,status,social")
    .neq("status", "arquivado")
    .order("sort_order");

  // biome-ignore lint/suspicious/noExplicitAny: linha crua do Supabase
  const results = ((products ?? []) as any[]).map((p): ProductMetrics => {
    const s: Stripe | null = p.social?.stripe ?? null;
    return {
      id: p.id,
      slug: p.slug,
      name: p.name,
      status: p.status,
      app: s?.conta ?? null,
      hasKey: !!s,
      metrics: daStripe(s),
      planos: p.social?.planos ?? [],
      cadastrados: s?.clientes ?? 0,
      recebido: s?.recebido ?? 0,
      lidoEm: s?.lido_em ?? null,
    };
  });

  // consolidado
  const totals = results.reduce(
    (acc, r) => {
      acc.mrr += r.metrics.mrr;
      acc.arr += r.metrics.arr;
      acc.customers += r.metrics.customers;
      acc.active += r.metrics.active;
      acc.trialing += r.metrics.trialing;
      acc.canceled += r.metrics.canceled;
      acc.pastDue += r.metrics.pastDue;
      if (r.metrics.customers > 0) acc.payingProducts++;
      return acc;
    },
    { ...EMPTY_METRICS, products: results.length, payingProducts: 0 } as SaasMetrics & {
      products: number;
      payingProducts: number;
    },
  );
  totals.arpu = totals.customers ? totals.mrr / totals.customers : 0;
  const denom = totals.active + totals.canceled;
  totals.churnRate = denom ? totals.canceled / denom : 0;
  totals.ltv = totals.arpu / Math.max(totals.churnRate, 0.05);

  return { products: results, totals };
}

// Uma leitura por request, guardada 5 min. "Atualizar métricas" invalida a tag.
export const SAAS_METRICS_TAG = "saas-metrics";
const computeCached = unstable_cache(computeAllSaasMetrics, ["saas-metrics-trilho-v1"], {
  revalidate: 300,
  tags: [SAAS_METRICS_TAG],
});
export const getAllSaasMetrics = cache(computeCached);

const EMPTY_METRICS: SaasMetrics = {
  mrr: 0,
  arr: 0,
  arpu: 0,
  ltv: 0,
  customers: 0,
  active: 0,
  trialing: 0,
  canceled: 0,
  pastDue: 0,
  churnRate: 0,
  byPlan: [],
  recent: [],
};

// Métricas de um único produto pelo slug.
export async function getSaasMetricsBySlug(
  slug: string,
): Promise<{ app: string; hasKey: boolean; metrics: SaasMetrics } | null> {
  const admin = createAdminClient();
  const { data: product } = await admin.from("saas_products").select("slug,social").eq("slug", slug).maybeSingle();
  if (!product) return null;
  const s: Stripe | null = product.social?.stripe ?? null;
  return { app: s?.conta ?? product.slug, hasKey: !!s, metrics: daStripe(s) };
}
