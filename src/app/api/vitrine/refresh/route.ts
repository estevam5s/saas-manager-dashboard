import { NextResponse } from "next/server";

import { createAdminClient, createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

// Re-escaneia SEO/desempenho AO VIVO de cada SaaS e bumpa a versão do screenshot (shot_v),
// forçando o mshots a capturar uma prévia nova. É o "Atualizar vitrine".
async function scan(url: string) {
  try {
    const t0 = Date.now();
    const res = await fetch(url, {
      redirect: "follow",
      headers: { "User-Agent": "saas-manager-vitrine/1.0" },
      signal: AbortSignal.timeout(12_000),
    });
    const ttfb = Date.now() - t0;
    const html = await res.text().catch(() => "");
    const h = res.headers;
    const pick = (re: RegExp) => (html.match(re)?.[1] || "").trim();
    const title = pick(/<title[^>]*>([^<]*)<\/title>/i);
    const description = pick(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']*)["']/i);
    const ogTitle = pick(/<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']*)["']/i);
    const ogImage = pick(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']*)["']/i);
    const canonical = pick(/<link[^>]+rel=["']canonical["'][^>]+href=["']([^"']*)["']/i);
    const hasViewport = /<meta[^>]+name=["']viewport["']/i.test(html);
    const h1Count = (html.match(/<h1[\s>]/gi) || []).length;
    const ogPresent = !!ogTitle || !!ogImage;
    let score = 0;
    if (title) score += 20;
    if (description) score += 20;
    if (hasViewport) score += 15;
    if (ogPresent) score += 20;
    if (h1Count === 1) score += 15;
    if (canonical) score += 10;
    const seo = {
      title,
      description,
      og_title: ogTitle,
      og_image: ogImage,
      canonical,
      has_viewport: hasViewport,
      h1_count: h1Count,
      og_present: ogPresent,
      score,
    };
    const performance = {
      status: res.status,
      ttfb_ms: ttfb,
      https: url.startsWith("https://"),
      hsts: !!h.get("strict-transport-security"),
      csp: !!h.get("content-security-policy"),
      compressed: /gzip|br|deflate/.test(h.get("content-encoding") || ""),
    };
    return { seo, performance };
  } catch (e: any) {
    return { performance: { error: e?.message || "inacessível" } };
  }
}

// Usa o og:image real da landing como prévia (hospedado no próprio SaaS) — sem depender de
// screenshot de terceiros. Ícones/favicons/logos NÃO são prévia: viram null (o card mostra o
// cartão de marca com o logo centralizado).
function pickPreview(ogImage: string | null | undefined, base: string): string | null {
  if (!ogImage) return null;
  let img = ogImage.trim();
  if (img.startsWith("//")) img = "https:" + img;
  else if (img.startsWith("/")) {
    try {
      const u = new URL(base);
      img = `${u.protocol}//${u.host}${img}`;
    } catch {
      /* URL base inválida: mantém a imagem como veio */
    }
  } else if (!/^https?:/.test(img)) img = base.replace(/\/$/, "") + "/" + img;
  const isLogo = /favicon|icon\.png|logo\.png|brand-logo|apple-icon/i.test(img);
  return isLogo ? null : img;
}

export async function POST(req: Request) {
  // Re-escanear todos os SaaS e gravar no banco é ação do administrador.
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if ((user?.app_metadata as { role?: string } | undefined)?.role !== "admin") {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }
  const admin = createAdminClient();
  const { slug } = (await req.json().catch(() => ({}))) as { slug?: string };

  let query = admin.from("saas_products").select("id,slug,domain,vercel_url,social").neq("status", "arquivado");
  if (slug) query = query.eq("slug", slug);
  const { data: products } = await query;
  const list = products || [];
  const shotV = Date.now();

  // re-scan em paralelo (limitado pelo timeout individual) e grava social atualizado
  const results = await Promise.allSettled(
    list.map(async (p: any) => {
      const url = p.vercel_url || (p.domain ? `https://${p.domain}` : null);
      const scanned = url ? await scan(url) : {};
      // shot_url = og:image real da landing (re-lido no scan). Ícone/logo -> null (cartão de marca).
      const ogImage = (scanned as any)?.seo?.og_image as string | undefined;
      const shot_url = url ? pickPreview(ogImage, url) : (p.social?.shot_url ?? null);
      const social = { ...(p.social || {}), ...scanned, shot_v: shotV, shot_url };
      await admin.from("saas_products").update({ social }).eq("id", p.id);
      return p.slug;
    }),
  );
  const ok = results.filter((r) => r.status === "fulfilled").length;
  return NextResponse.json({ ok: true, updated: ok, total: list.length, shot_v: shotV });
}
