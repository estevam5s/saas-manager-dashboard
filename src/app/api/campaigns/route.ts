import { NextResponse } from "next/server";

import { createCampaignsClient, UTM_TEMPLATE } from "@/lib/supabase/campaigns";
import { createClient, createAdminClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

async function requireAdmin() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: NextResponse.json({ error: "unauthorized" }, { status: 401 }) };
  const role = (user.app_metadata as { role?: string } | null)?.role;
  if (role !== "admin") return { error: NextResponse.json({ error: "forbidden" }, { status: 403 }) };
  return { user };
}

// GET — campanhas (opcional ?saas=slug) + totais
export async function GET(req: Request) {
  const { error } = await requireAdmin();
  if (error) return error;
  const db = createCampaignsClient();
  const saas = new URL(req.url).searchParams.get("saas");
  let query = db.from("campaigns").select("*").order("created_at", { ascending: false });
  if (saas) query = query.eq("saas_slug", saas);
  const { data: campaigns } = await query;
  const totals = (campaigns ?? []).reduce(
    (a: Record<string, number>, c: Record<string, number>) => ({
      spend: a.spend + (c.total_spend_cents || 0),
      revenue: a.revenue + (c.revenue_cents || 0),
      results: a.results + (c.results || 0),
      budget: a.budget + (c.daily_budget_cents || 0),
    }),
    { spend: 0, revenue: 0, results: 0, budget: 0 },
  );
  return NextResponse.json({ campaigns: campaigns ?? [], totals, utm_template: UTM_TEMPLATE });
}

// POST — cria campanha em RASCUNHO para um SaaS (produto). Nunca publica.
export async function POST(req: Request) {
  const { error } = await requireAdmin();
  if (error) return error;
  const b = await req.json().catch(() => ({}));
  if (!b.saas_slug) return NextResponse.json({ error: "saas_slug obrigatório" }, { status: 400 });

  // dados do produto (Saastra) para preencher defaults
  const admin = createAdminClient();
  const { data: product } = await admin
    .from("saas_products")
    .select("slug,name,vercel_url")
    .eq("slug", b.saas_slug)
    .maybeSingle();
  if (!product) return NextResponse.json({ error: "SaaS não encontrado" }, { status: 404 });

  const db = createCampaignsClient();
  const { data, error: e } = await db
    .from("campaigns")
    .insert({
      saas_slug: product.slug,
      name: b.name || `${product.name} — Captação de Leads`,
      platform: "meta",
      objective: b.objective || "leads",
      conversion_location: "site",
      performance_goal: "landing_page_views",
      status: "rascunho",
      meta_account_id: b.meta_account_id || null,
      fb_page: b.fb_page || product.name,
      destination_url: b.destination_url || product.vercel_url,
      utm_params: b.utm_params || UTM_TEMPLATE,
      daily_budget_cents: b.daily_budget_cents ?? 2000,
      currency: "BRL",
      created_by: "saastra",
      notes: b.notes || "Rascunho criado no painel. A skill do Claude executa a criação no Meta (sem publicar).",
    })
    .select()
    .single();
  if (e) return NextResponse.json({ error: e.message }, { status: 400 });
  return NextResponse.json({ campaign: data });
}

// PATCH — status/gasto/ids (usado pela skill após criar no Meta ou pelo painel)
export async function PATCH(req: Request) {
  const { error } = await requireAdmin();
  if (error) return error;
  const b = await req.json().catch(() => ({}));
  if (!b.id) return NextResponse.json({ error: "id obrigatório" }, { status: 400 });
  const db = createCampaignsClient();
  const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
  for (const k of [
    "name", "status", "objective", "daily_budget_cents", "total_spend_cents", "impressions",
    "clicks", "results", "revenue_cents", "meta_campaign_id", "meta_account_id", "destination_url", "notes",
  ]) if (b[k] !== undefined) patch[k] = b[k];
  if (patch.status === "ativa" && !b.meta_campaign_id) {
    const { data: cur } = await db.from("campaigns").select("meta_campaign_id").eq("id", b.id).maybeSingle();
    if (!cur?.meta_campaign_id) return NextResponse.json({ error: "Campanha sem meta_campaign_id não pode ficar ativa." }, { status: 400 });
  }
  const { data, error: e } = await db.from("campaigns").update(patch).eq("id", b.id).select().single();
  if (e) return NextResponse.json({ error: e.message }, { status: 400 });
  return NextResponse.json({ campaign: data });
}

export async function DELETE(req: Request) {
  const { error } = await requireAdmin();
  if (error) return error;
  const id = new URL(req.url).searchParams.get("id");
  if (!id) return NextResponse.json({ error: "id obrigatório" }, { status: 400 });
  await createCampaignsClient().from("campaigns").delete().eq("id", id);
  return NextResponse.json({ ok: true });
}
