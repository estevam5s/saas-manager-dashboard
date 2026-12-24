import { NextRequest, NextResponse } from "next/server";
import { createClient, createAdminClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

// Lista os produtos ativos (com preços) da conta Stripe de um SaaS.
// Recebe ?productId=<id do saas_products>; usa a sk/rk salva em saas_env_vars.

async function stripeGet(key: string, path: string) {
  const r = await fetch(`https://api.stripe.com/v1/${path}`, {
    headers: { Authorization: `Bearer ${key}` },
    cache: "no-store",
  });
  const body = await r.json().catch(() => null);
  return { ok: r.ok, status: r.status, body };
}

function fmtPrice(p: any): string {
  if (p.unit_amount == null) return p.billing_scheme === "tiered" ? "por faixas" : "custom";
  const v = (p.unit_amount / 100).toLocaleString("pt-BR", { style: "currency", currency: (p.currency || "brl").toUpperCase() });
  if (p.recurring) {
    const int = p.recurring.interval === "month" ? "mês" : p.recurring.interval === "year" ? "ano" : p.recurring.interval;
    const n = p.recurring.interval_count > 1 ? `${p.recurring.interval_count} ` : "";
    return `${v}/${n}${int}`;
  }
  return `${v} (única)`;
}

export async function GET(req: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "não autenticado" }, { status: 401 });
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
  if (profile?.role && !["admin", "superadmin"].includes(profile.role)) {
    return NextResponse.json({ error: "acesso restrito" }, { status: 403 });
  }

  const productId = req.nextUrl.searchParams.get("productId");
  if (!productId) return NextResponse.json({ error: "productId obrigatório" }, { status: 400 });

  const admin = createAdminClient();
  const { data: rows } = await admin.from("saas_env_vars").select("key,value").eq("product_id", productId)
    .in("key", ["STRIPE_SECRET_KEY", "STRIPE_RESTRICTED_KEY"]);
  const key = rows?.find((r: any) => r.key === "STRIPE_SECRET_KEY" && r.value)?.value
    ?? rows?.find((r: any) => r.value)?.value;
  if (!key) return NextResponse.json({ hasKey: false, products: [], note: "sem chave Stripe salva p/ este SaaS" });

  try {
    const [prods, prices] = await Promise.all([
      stripeGet(key, "products?active=true&limit=100"),
      stripeGet(key, "prices?active=true&limit=100"),
    ]);
    if (!prods.ok) {
      const msg = prods.body?.error?.message ?? `HTTP ${prods.status}`;
      if (prods.status === 401) return NextResponse.json({ hasKey: true, products: [], error: "chave Stripe inválida/expirada" });
      if (prods.status === 403) return NextResponse.json({ hasKey: true, products: [], error: "chave sem permissão p/ listar produtos" });
      return NextResponse.json({ hasKey: true, products: [], error: String(msg).slice(0, 160) });
    }

    const priceByProduct = new Map<string, any[]>();
    for (const p of prices.ok ? (prices.body?.data ?? []) : []) {
      const pid = typeof p.product === "string" ? p.product : p.product?.id;
      if (!pid) continue;
      if (!priceByProduct.has(pid)) priceByProduct.set(pid, []);
      priceByProduct.get(pid)!.push(p);
    }

    const products = (prods.body?.data ?? []).map((p: any) => ({
      id: p.id,
      name: p.name,
      livemode: p.livemode,
      prices: (priceByProduct.get(p.id) ?? [])
        .sort((a: any, b: any) => (a.unit_amount ?? 0) - (b.unit_amount ?? 0))
        .map((pr: any) => ({ id: pr.id, label: fmtPrice(pr), nickname: pr.nickname })),
    }));

    return NextResponse.json({
      hasKey: true,
      livemode: products[0]?.livemode ?? key.includes("_live_"),
      count: products.length,
      priceCount: prices.ok ? (prices.body?.data ?? []).length : 0,
      products,
    });
  } catch (e: any) {
    return NextResponse.json({ hasKey: true, products: [], error: e.message });
  }
}
