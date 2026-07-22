import "server-only";

import { cache } from "react";

import { createAdminClient } from "@/lib/supabase/server";
import { fetchSaasMetrics, type SaasMetrics } from "@/lib/saas-metrics";

// Limita a concorrência das chamadas à Stripe para não estourar o rate limit do Search.
async function mapLimit<T, R>(items: T[], limit: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length);
  let i = 0;
  async function worker() {
    while (i < items.length) {
      const idx = i++;
      out[idx] = await fn(items[idx]);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return out;
}

export type ProductMetrics = {
  id: string;
  slug: string;
  name: string;
  status: string;
  app: string | null;
  hasKey: boolean;
  metrics: SaasMetrics;
};

// Lê as chaves/app de cada produto (saas_env_vars) — só no servidor (service role).
async function keysByProduct() {
  const admin = createAdminClient();
  const { data } = await admin.from("saas_env_vars").select("product_id,key,value").in("key", ["STRIPE_SECRET_KEY", "STRIPE_APP"]);
  const map = new Map<string, { key?: string; app?: string }>();
  for (const e of (data ?? []) as any[]) {
    const cur = map.get(String(e.product_id)) ?? {};
    if (e.key === "STRIPE_SECRET_KEY") cur.key = String(e.value);
    if (e.key === "STRIPE_APP") cur.app = String(e.value);
    map.set(String(e.product_id), cur);
  }
  return map;
}

// Computa as métricas de todos os SaaS (concorrência limitada p/ não estourar o rate limit).
async function computeAllSaasMetrics(): Promise<{ products: ProductMetrics[]; totals: SaasMetrics & { products: number; payingProducts: number } }> {
  const admin = createAdminClient();
  const [{ data: products }, keys] = await Promise.all([
    admin.from("saas_products").select("id,slug,name,status").order("sort_order"),
    keysByProduct(),
  ]);

  const list = (products ?? []) as any[];
  // no máx. 3 SaaS por vez (cada um faz subscriptions.search paginado)
  const results = await mapLimit(list, 3, async (p): Promise<ProductMetrics> => {
    const env = keys.get(String(p.id)) ?? {};
    const app = env.app ?? p.slug;
    const metrics = env.key ? await fetchSaasMetrics(env.key, app) : { ...EMPTY_METRICS };
    return { id: p.id, slug: p.slug, name: p.name, status: p.status, app: env.app ?? null, hasKey: !!env.key, metrics };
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
    { ...EMPTY_METRICS, products: results.length, payingProducts: 0 } as SaasMetrics & { products: number; payingProducts: number },
  );
  totals.arpu = totals.customers ? totals.mrr / totals.customers : 0;
  const denom = totals.active + totals.canceled;
  totals.churnRate = denom ? totals.canceled / denom : 0;
  totals.ltv = totals.arpu / Math.max(totals.churnRate, 0.05);

  return { products: results, totals };
}

// Dedupe por request (React cache): MetricCards + SaasMetricsTable compartilham 1 cálculo.
// Cálculo ao vivo a cada carregamento; a concorrência limitada + retry 429 evita o rate limit.
export const getAllSaasMetrics = cache(computeAllSaasMetrics);

const EMPTY_METRICS: SaasMetrics = {
  mrr: 0, arr: 0, arpu: 0, ltv: 0, customers: 0, active: 0, trialing: 0,
  canceled: 0, pastDue: 0, churnRate: 0, byPlan: [], recent: [],
};

// Métricas de um único produto pelo slug.
export async function getSaasMetricsBySlug(slug: string): Promise<{ app: string; hasKey: boolean; metrics: SaasMetrics } | null> {
  const admin = createAdminClient();
  const { data: product } = await admin.from("saas_products").select("id,slug").eq("slug", slug).maybeSingle();
  if (!product) return null;
  const keys = await keysByProduct();
  const env = keys.get(String(product.id)) ?? {};
  const app = env.app ?? product.slug;
  const metrics = env.key ? await fetchSaasMetrics(env.key, app) : { ...EMPTY_METRICS };
  return { app, hasKey: !!env.key, metrics };
}
