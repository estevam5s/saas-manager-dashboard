import { authenticateAdmin, unauthorized } from "@/lib/admin-auth";
import { getAllSaasMetrics } from "@/lib/saas-metrics-server";
import { createAdminClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, x-admin-key",
};
export function OPTIONS() {
  return new Response(null, { status: 204, headers: cors });
}

// Visão geral consolidada de TODO o sistema SaaS.
export async function GET(req: Request) {
  if (!(await authenticateAdmin(req))) return unauthorized();
  const admin = createAdminClient();

  const [{ data: products }, { data: finances }, { data: metrics }, { data: profiles }] = await Promise.all([
    admin.from("saas_products").select("*").neq("status", "arquivado").order("sort_order"),
    admin.from("saas_finances").select("type, amount"),
    admin.from("saas_metrics").select("product_id, mrr, arr, clients, date").order("date", { ascending: false }),
    admin.from("profiles").select("id, email, name, role"),
  ]);

  const list = products ?? [];
  const byStatus: Record<string, number> = {};
  const byCategory: Record<string, number> = {};
  let monthlyRevenue = 0;
  let monthlyCost = 0;
  let clients = 0;
  for (const p of list) {
    byStatus[p.status || "?"] = (byStatus[p.status || "?"] || 0) + 1;
    if (p.category) byCategory[p.category] = (byCategory[p.category] || 0) + 1;
    monthlyRevenue += Number(p.monthly_revenue) || 0;
    monthlyCost += Number(p.monthly_cost) || 0;
    clients += Number(p.clients) || 0;
  }

  let receita = 0;
  let despesa = 0;
  for (const f of finances ?? []) {
    if (f.type === "receita") receita += Number(f.amount) || 0;
    else if (f.type === "despesa") despesa += Number(f.amount) || 0;
  }

  // MRR mais recente por produto (do banco)
  const latestMrr = new Map<string, number>();
  for (const m of metrics ?? []) {
    if (!latestMrr.has(m.product_id)) latestMrr.set(m.product_id, Number(m.mrr) || 0);
  }
  const mrrDb = [...latestMrr.values()].reduce((a, b) => a + b, 0);

  // MRR/ARR ao vivo do Stripe (todas as contas com chave) — best-effort.
  let mrrLive = 0;
  let arrLive = 0;
  let liveCustomers = 0;
  let ltv = 0;
  try {
    const live = await getAllSaasMetrics();
    mrrLive = live.totals.mrr || 0;
    arrLive = live.totals.arr || 0;
    liveCustomers = live.totals.customers || 0;
    ltv = live.totals.ltv || 0;
  } catch {
    /* Stripe indisponível — usa o do banco */
  }
  const mrr = mrrLive || mrrDb;
  const arr = arrLive || mrr * 12;

  // Alertas: renovação de domínio próxima (<= 15 dias)
  const alerts: { level: string; msg: string; saas?: string }[] = [];
  const now = Date.now();
  for (const p of list) {
    if (p.domain_renewal_date) {
      const days = Math.ceil((new Date(p.domain_renewal_date).getTime() - now) / 86400000);
      if (days >= 0 && days <= 15)
        alerts.push({ level: "warn", msg: `Domínio de '${p.name}' renova em ${days} dia(s).`, saas: p.slug });
      else if (days < 0)
        alerts.push({ level: "error", msg: `Domínio de '${p.name}' VENCIDO há ${-days} dia(s).`, saas: p.slug });
    }
  }
  if (alerts.length === 0) alerts.push({ level: "ok", msg: "Nenhum alerta de infraestrutura pendente." });

  // Meta do mês (soma dos preços mensais como proxy) vs receita
  const meta =
    list.reduce((a: number, p: any) => a + (Number(p.monthly_price) || 0) * (Number(p.clients) || 0), 0) ||
    monthlyRevenue ||
    1;

  return Response.json(
    {
      totals: {
        saas: list.length,
        clients,
        mrr,
        mrrDb,
        mrrLive,
        arr,
        ltv,
        liveCustomers,
        monthlyRevenue,
        monthlyCost,
        lucro: monthlyRevenue - monthlyCost,
        receitaTotal: receita,
        despesaTotal: despesa,
        admins: (profiles ?? []).filter((p: { role: string }) => p.role === "admin").length,
        churn: 0,
      },
      meta: { alvo: meta, atingido: monthlyRevenue, pct: Math.min(100, Math.round((monthlyRevenue / meta) * 100)) },
      alerts,
      byStatus,
      byCategory,
      updatedAt: new Date().toISOString(),
    },
    { headers: cors },
  );
}
