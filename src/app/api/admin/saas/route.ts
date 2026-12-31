import { authenticateAdmin, parseRepo, unauthorized } from "@/lib/admin-auth";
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

// Lista TODOS os SaaS com dados consolidados (produto + MRR/clientes + repo + contagem de envs).
export async function GET(req: Request) {
  if (!(await authenticateAdmin(req))) return unauthorized();
  const admin = createAdminClient();

  const [{ data: products }, { data: metrics }, { data: envCounts }] = await Promise.all([
    admin.from("saas_products").select("*").neq("status", "arquivado").order("sort_order"),
    admin.from("saas_metrics").select("product_id, mrr, clients, date").order("date", { ascending: false }),
    admin.from("saas_env_vars").select("product_id"),
  ]);

  const latest = new Map<string, any>();
  for (const m of metrics ?? []) if (!latest.has(m.product_id)) latest.set(m.product_id, m);
  const envByProduct = new Map<string, number>();
  for (const e of envCounts ?? []) envByProduct.set(e.product_id, (envByProduct.get(e.product_id) || 0) + 1);

  const items = (products ?? []).map((p: any) => {
    const m = latest.get(p.id);
    return {
      id: p.id,
      slug: p.slug,
      name: p.name,
      category: p.category,
      status: p.status,
      domain: p.domain,
      url: p.vercel_url || (p.domain ? `https://${p.domain}` : null),
      repo: p.repo_url,
      repo_parsed: parseRepo(p.repo_url),
      supabase_ref: p.supabase_ref,
      stripe_account: p.stripe_account,
      monthly_price: Number(p.monthly_price) || 0,
      yearly_price: Number(p.yearly_price) || 0,
      lifetime_price: Number(p.lifetime_price) || 0,
      clients: m?.clients ?? p.clients ?? 0,
      mrr: Number(m ? m.mrr : p.monthly_revenue) || 0,
      monthly_revenue: Number(p.monthly_revenue) || 0,
      monthly_cost: Number(p.monthly_cost) || 0,
      env_count: envByProduct.get(p.id) || 0,
      has_repo: !!parseRepo(p.repo_url),
      updated_at: p.updated_at,
    };
  });

  return Response.json({ count: items.length, items }, { headers: cors });
}
