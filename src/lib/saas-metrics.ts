// Métricas reais de cada SaaS via Stripe, filtradas por metadata.app.
// Como todos os SaaS compartilham a mesma conta Stripe, o filtro por app é obrigatório
// para que MRR/clientes não somem o ecossistema inteiro em cada produto.
import Stripe from "stripe";

export type SaasMetrics = {
  mrr: number;
  arr: number;
  arpu: number;
  ltv: number;
  customers: number; // assinantes únicos
  active: number;
  trialing: number;
  canceled: number;
  pastDue: number;
  churnRate: number; // 0..1
  byPlan: { plan: string; count: number; mrr: number }[];
  recent: { email: string; plan: string; status: string; since: string }[];
  error?: string;
};

const EMPTY: SaasMetrics = {
  mrr: 0, arr: 0, arpu: 0, ltv: 0, customers: 0, active: 0, trialing: 0,
  canceled: 0, pastDue: 0, churnRate: 0, byPlan: [], recent: [],
};

const monthly = (sub: Stripe.Subscription) => {
  const it = sub.items.data[0];
  const amt = (it?.price?.unit_amount ?? 0) / 100;
  return it?.price?.recurring?.interval === "year" ? amt / 12 : amt;
};

const planOf = (sub: Stripe.Subscription) =>
  sub.metadata?.plan_slug || sub.items.data[0]?.price?.nickname || sub.items.data[0]?.price?.id?.slice(0, 8) || "—";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// Executa uma chamada Stripe com retry/backoff em caso de 429 (rate limit).
async function withRetry<T>(fn: () => Promise<T>, tries = 4): Promise<T> {
  let lastErr: any;
  for (let i = 0; i < tries; i++) {
    try {
      return await fn();
    } catch (e: any) {
      lastErr = e;
      const is429 = e?.statusCode === 429 || e?.code === "rate_limit" || /rate limit/i.test(e?.message || "");
      if (!is429 || i === tries - 1) throw e;
      await sleep(400 * Math.pow(2, i) + Math.random() * 200); // 0.4s, 0.8s, 1.6s ...
    }
  }
  throw lastErr;
}

// Busca todas as assinaturas de um app (search paginado) com a chave do produto.
export async function fetchSaasMetrics(key: string, app: string): Promise<SaasMetrics> {
  if (!key) return { ...EMPTY, error: "sem chave Stripe" };
  const stripe = new Stripe(key, { apiVersion: "2024-06-20" as any, maxNetworkRetries: 2 });
  const out: SaasMetrics = { ...EMPTY, byPlan: [], recent: [] };
  const planAgg = new Map<string, { count: number; mrr: number }>();

  try {
    let page: string | undefined;
    let guard = 0;
    do {
      const res: Stripe.ApiSearchResult<Stripe.Subscription> = await withRetry(() =>
        stripe.subscriptions.search({
          query: `metadata['app']:'${app}'`,
          limit: 100,
          page,
          expand: ["data.customer"],
        }),
      );
      for (const sub of res.data) {
        const m = monthly(sub);
        const plan = planOf(sub);
        if (sub.status === "active") out.active++;
        else if (sub.status === "trialing") out.trialing++;
        else if (sub.status === "canceled") out.canceled++;
        else if (sub.status === "past_due") out.pastDue++;

        if (sub.status === "active" || sub.status === "trialing") {
          out.mrr += m;
          const agg = planAgg.get(plan) ?? { count: 0, mrr: 0 };
          agg.count++; agg.mrr += m;
          planAgg.set(plan, agg);
        }
        if (out.recent.length < 20) {
          const cust = sub.customer as Stripe.Customer;
          out.recent.push({
            email: (typeof cust === "object" && cust?.email) || sub.metadata?.user_id || "—",
            plan, status: sub.status, since: new Date(sub.created * 1000).toLocaleDateString("pt-BR"),
          });
        }
      }
      page = res.next_page ?? undefined;
    } while (page && ++guard < 20);
  } catch (e: any) {
    return { ...out, error: e.message };
  }

  out.customers = out.active + out.trialing;
  out.arr = out.mrr * 12;
  out.arpu = out.customers ? out.mrr / out.customers : 0;
  const denom = out.active + out.canceled;
  out.churnRate = denom ? out.canceled / denom : 0;
  // LTV = ARPU / churn (com piso de 5% p/ não explodir), proxy padrão de SaaS.
  out.ltv = out.arpu / Math.max(out.churnRate, 0.05);
  out.byPlan = [...planAgg.entries()].map(([plan, v]) => ({ plan, count: v.count, mrr: v.mrr })).sort((a, b) => b.mrr - a.mrr);
  return out;
}

export const fmtBRL = (v: number) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(v || 0);
export const fmtNum = (v: number) => new Intl.NumberFormat("pt-BR").format(v || 0);
