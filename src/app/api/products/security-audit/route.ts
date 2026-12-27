import { NextResponse } from "next/server";

import { auditar } from "@/lib/auditoria";
import { ehAdmin } from "@/lib/papel";
import { createAdminClient, createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
export const maxDuration = 120;

export async function POST(req: Request) {
  const { slug } = (await req.json().catch(() => ({}))) as { slug?: string };
  if (!slug) return NextResponse.json({ error: "slug obrigatório" }, { status: 400 });

  // exige usuário autenticado no painel
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  if (!ehAdmin(user)) return NextResponse.json({ error: "acesso restrito" }, { status: 403 });

  const admin = createAdminClient();
  const { data: product } = await admin
    .from("saas_products")
    .select("id,slug,domain,vercel_url,social")
    .eq("slug", slug)
    .maybeSingle();
  if (!product) return NextResponse.json({ error: "produto não encontrado" }, { status: 404 });
  const url = product.vercel_url || (product.domain ? `https://${product.domain}` : null);
  if (!url) return NextResponse.json({ error: "produto sem URL pública para auditar" }, { status: 400 });

  const security = await auditar(url);
  // grava em social.security (mescla o social existente)
  const social = { ...(product.social || {}), security };
  await admin.from("saas_products").update({ social }).eq("id", product.id);

  return NextResponse.json({ ok: true, security });
}
