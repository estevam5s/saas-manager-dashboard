import { type NextRequest, NextResponse } from "next/server";

import { igualSeguro } from "@/lib/segredo";
import { createAdminClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

export function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: cors });
}

// Atualiza preços/planos/funcionalidades de um SaaS (saas_products).
// Protegido pela mesma chave do overview (?key= ou Bearer). Usado pelo /admin/saas do portfólio.
export async function POST(req: NextRequest) {
  const url = new URL(req.url);
  const provided = url.searchParams.get("key") || (req.headers.get("authorization") || "").replace("Bearer ", "");
  const expected = process.env.SAAS_OVERVIEW_KEY || "";
  if (!igualSeguro(provided, expected)) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401, headers: cors });
  }

  const body = await req.json().catch(() => ({}) as any);
  const slug = String(body.slug || "").trim();
  if (!slug) return NextResponse.json({ error: "slug_required" }, { status: 400, headers: cors });

  const admin = createAdminClient();
  const { data: current } = await admin.from("saas_products").select("social").eq("slug", slug).maybeSingle();
  if (!current) return NextResponse.json({ error: "not_found" }, { status: 404, headers: cors });

  const patch: Record<string, any> = {};
  for (const f of ["monthly_price", "yearly_price", "lifetime_price"]) {
    if (body[f] !== undefined && body[f] !== null && body[f] !== "") patch[f] = Number(body[f]) || 0;
  }
  if (body.category !== undefined) patch.category = String(body.category);

  // mescla o social (preserva vitrine_* e outras chaves)
  const social = { ...((current as any).social || {}) };
  if (Array.isArray(body.features)) social.features = body.features.map((s: any) => String(s).trim()).filter(Boolean);
  if (typeof body.tagline === "string") social.vitrine_tagline = body.tagline;
  if (typeof body.description === "string") social.vitrine_description = body.description;
  patch.social = social;

  const { error } = await admin.from("saas_products").update(patch).eq("slug", slug);
  if (error) return NextResponse.json({ error: error.message }, { status: 500, headers: cors });
  return NextResponse.json({ ok: true }, { headers: cors });
}
