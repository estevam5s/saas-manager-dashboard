import { authenticateAdmin, parseRepo, unauthorized } from "@/lib/admin-auth";
import { abrir } from "@/lib/cifra-cofre";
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

// Detalhe COMPLETO de um SaaS: produto + env vars + métricas + finanças + ofertas + logs + repo.
export async function GET(req: Request, ctx: { params: Promise<{ slug: string }> }) {
  const id = await authenticateAdmin(req);
  if (!id) return unauthorized();
  const { slug } = await ctx.params;
  const admin = createAdminClient();

  const { data: product } = await admin.from("saas_products").select("*").eq("slug", slug).maybeSingle();
  if (!product) return Response.json({ error: "not_found" }, { status: 404, headers: cors });

  const url = new URL(req.url);
  const includeSecrets = url.searchParams.get("secrets") === "1";

  const [{ data: envs }, { data: metrics }, { data: finances }, { data: offers }, { data: logs }] = await Promise.all([
    admin.from("saas_env_vars").select("*").eq("product_id", product.id).order("category"),
    admin.from("saas_metrics").select("*").eq("product_id", product.id).order("date", { ascending: false }).limit(90),
    admin.from("saas_finances").select("*").eq("product_id", product.id).order("date", { ascending: false }).limit(200),
    admin.from("saas_offers").select("*").eq("product_id", product.id).order("created_at", { ascending: false }),
    admin
      .from("saas_logs")
      .select("*")
      .eq("product_id", product.id)
      .order("created_at", { ascending: false })
      .limit(100),
  ]);

  const envList = abrir(envs).map((e: any) => ({
    key: e.key,
    value: includeSecrets ? e.value : e.is_secret ? maskSecret(e.value) : e.value,
    category: e.category,
    is_secret: e.is_secret,
  }));

  let finReceita = 0;
  let finDespesa = 0;
  for (const f of finances ?? []) {
    if (f.type === "receita") finReceita += Number(f.amount) || 0;
    else if (f.type === "despesa") finDespesa += Number(f.amount) || 0;
  }

  return Response.json(
    {
      product,
      repo_parsed: parseRepo(product.repo_url),
      env_vars: envList,
      metrics: metrics ?? [],
      finances: { items: finances ?? [], receita: finReceita, despesa: finDespesa, saldo: finReceita - finDespesa },
      offers: offers ?? [],
      logs: logs ?? [],
    },
    { headers: cors },
  );
}

// PATCH — gerenciamento avançado: atualiza campos do produto (status, preços, urls, etc.).
export async function PATCH(req: Request, ctx: { params: Promise<{ slug: string }> }) {
  const id = await authenticateAdmin(req);
  if (!id) return unauthorized();
  const { slug } = await ctx.params;
  const admin = createAdminClient();

  let body: any = {};
  try {
    body = await req.json();
  } catch {
    /* noop */
  }
  const allowed = [
    "name",
    "description",
    "category",
    "status",
    "domain",
    "vercel_url",
    "repo_url",
    "supabase_ref",
    "supabase_url",
    "stripe_account",
    "monthly_price",
    "yearly_price",
    "lifetime_price",
    "clients",
    "monthly_revenue",
    "monthly_cost",
    "sort_order",
  ];
  const patch: Record<string, any> = {};
  for (const k of allowed) if (k in body) patch[k] = body[k];
  if (Object.keys(patch).length === 0) {
    return Response.json({ error: "nada para atualizar" }, { status: 400, headers: cors });
  }
  patch.updated_at = new Date().toISOString();

  const { data, error } = await admin.from("saas_products").update(patch).eq("slug", slug).select().maybeSingle();
  if (error) return Response.json({ error: error.message }, { status: 400, headers: cors });

  await admin.from("saas_logs").insert({
    product_id: data?.id,
    action: "admin_update",
    detail: `Campos: ${Object.keys(patch).join(", ")}`,
    level: "info",
    actor: id.email || id.mode,
  });

  return Response.json({ ok: true, product: data }, { headers: cors });
}

function maskSecret(v?: string | null): string {
  if (!v) return "";
  if (v.length <= 8) return "••••";
  return `${v.slice(0, 4)}••••${v.slice(-4)}`;
}
