import { NextResponse } from "next/server";

import { createCampaignsClient } from "@/lib/supabase/campaigns";
import { createAdminClient, createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

// Relatório executivo que os AGENTES acessam: SaaS (clientes/MRR), campanhas (gasto/ROAS) e infra.
// Serve os painéis do console e é a "fonte de verdade" que a skill/bridge do OpenClaw expõe aos agents.
export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  if ((user.app_metadata as { role?: string } | null)?.role !== "admin")
    return NextResponse.json({ error: "forbidden" }, { status: 403 });

  const admin = createAdminClient();
  const campaignsDb = createCampaignsClient();

  const [{ data: products }, { data: campaigns }] = await Promise.all([
    admin
      .from("saas_products")
      .select("slug,name,category,status,vercel_url,clients,monthly_revenue,monthly_cost")
      .neq("status", "arquivado")
      .order("monthly_revenue", { ascending: false }),
    campaignsDb.from("campaigns").select("saas_slug,status,total_spend_cents,revenue_cents,results,daily_budget_cents"),
  ]);

  const prods = (products ?? []) as Array<{
    slug?: string;
    name?: string;
    category?: string | null;
    status?: string;
    vercel_url?: string | null;
    clients?: number | null;
    monthly_revenue?: number | null;
    monthly_cost?: number | null;
  }>;
  const camps = (campaigns ?? []) as Array<{
    saas_slug?: string | null;
    status?: string;
    total_spend_cents?: number;
    revenue_cents?: number;
    results?: number;
    daily_budget_cents?: number;
  }>;
  const saas = {
    total: prods.length,
    ativos: prods.filter((p) => p.status === "ativo").length,
    clientes: prods.reduce((a, p) => a + (p.clients || 0), 0),
    mrr_cents: prods.reduce((a, p) => a + (p.monthly_revenue || 0), 0),
    custo_cents: prods.reduce((a, p) => a + (p.monthly_cost || 0), 0),
    itens: prods,
  };
  const campaignsSummary = {
    total: camps.length,
    gasto_cents: camps.reduce((a, c) => a + (c.total_spend_cents || 0), 0),
    receita_cents: camps.reduce((a, c) => a + (c.revenue_cents || 0), 0),
    leads: camps.reduce((a, c) => a + (c.results || 0), 0),
    ativas: camps.filter((c) => c.status === "ativa").length,
    rascunhos: camps.filter((c) => c.status === "rascunho").length,
  };

  // Infra (best-effort, não bloqueia o relatório)
  const infra: Record<string, unknown> = {};
  const vpsUrl = process.env.VPS_AGENT_URL,
    vpsToken = process.env.VPS_AGENT_TOKEN;
  if (vpsUrl && vpsToken) {
    try {
      const r = await fetch(`${vpsUrl}/api/metrics`, {
        headers: { Authorization: `Bearer ${vpsToken}` },
        signal: AbortSignal.timeout(8000),
      });
      if (r.ok) {
        const m = await r.json();
        infra.vps = {
          cpu: m.cpu_percent,
          ram: m.mem_percent,
          disco: m.disk_percent,
          uptime_dias: Math.round((m.uptime_sec || 0) / 86400),
          containers: m.containers,
        };
      }
    } catch {
      /* ignore */
    }
  }
  const n8nUrl = process.env.N8N_API_URL,
    n8nKey = process.env.N8N_API_KEY;
  if (n8nUrl && n8nKey) {
    try {
      const r = await fetch(`${n8nUrl}/workflows?limit=100`, {
        headers: { "X-N8N-API-KEY": n8nKey, Accept: "application/json" },
        signal: AbortSignal.timeout(8000),
      });
      if (r.ok) {
        const d = await r.json();
        infra.n8n = {
          workflows: (d.data || []).length,
          ativos: (d.data || []).filter((w: { active?: boolean }) => w.active).length,
        };
      }
    } catch {
      /* ignore */
    }
  }

  return NextResponse.json({ saas, campaigns: campaignsSummary, infra, generated_at: new Date().toISOString() });
}
