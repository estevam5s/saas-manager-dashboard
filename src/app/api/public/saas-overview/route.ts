import { type NextRequest, NextResponse } from "next/server";

import { getAllSaasMetrics } from "@/lib/saas-metrics-server";
import { igualSeguro } from "@/lib/segredo";
import { createAdminClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

export function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: cors });
}

// Overview consolidado dos SaaS (produtos + métricas Stripe) para consumo externo
// (ex.: portfólio). Protegido por chave: ?key= ou Authorization: Bearer.
export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const provided = url.searchParams.get("key") || (req.headers.get("authorization") || "").replace("Bearer ", "");
  const expected = process.env.SAAS_OVERVIEW_KEY || "";
  if (!igualSeguro(provided, expected)) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401, headers: cors });
  }

  // métricas ao vivo (Stripe, concorrência limitada) + detalhes dos produtos
  const [{ products: metricsList, totals }, admin] = await Promise.all([
    getAllSaasMetrics(),
    Promise.resolve(createAdminClient()),
  ]);
  const { data: details } = await admin
    .from("saas_products")
    .select(
      "slug,name,description,category,status,image_url,domain,vercel_url,monthly_price,yearly_price,lifetime_price,social,sort_order",
    )
    .neq("status", "arquivado")
    .order("sort_order");

  const bySlug = new Map<string, any>();
  for (const m of metricsList) bySlug.set(m.slug, m);

  const products = ((details ?? []) as any[]).map((p) => {
    const m = bySlug.get(p.slug);
    const features = Array.isArray(p.social?.features) ? p.social.features : [];
    return {
      slug: p.slug,
      name: p.name,
      description: p.social?.vitrine_description || p.description || "",
      tagline: p.social?.vitrine_tagline || "",
      category: p.category || "",
      status: p.status,
      image_url: p.image_url || null,
      url: p.vercel_url || (p.domain ? `https://${p.domain}` : null),
      priceLabel: p.social?.vitrine_price || "",
      monthly_price: Number(p.monthly_price) || 0,
      yearly_price: Number(p.yearly_price) || 0,
      lifetime_price: Number(p.lifetime_price) || 0,
      features,
      hasKey: m?.hasKey ?? false,
      metrics: m?.metrics ?? null,
    };
  });

  return NextResponse.json({ totals, products, generatedAt: new Date().toISOString() }, { headers: cors });
}
