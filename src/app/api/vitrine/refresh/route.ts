import { NextResponse } from "next/server";

import { createAdminClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

// Re-escaneia SEO/desempenho AO VIVO de cada SaaS e bumpa a versão do screenshot (shot_v),
// forçando o mshots a capturar uma prévia nova. É o "Atualizar vitrine".
async function scan(url: string) {
  try {
    const t0 = Date.now();
    const res = await fetch(url, { redirect: "follow", headers: { "User-Agent": "saas-manager-vitrine/1.0" }, signal: AbortSignal.timeout(12_000) });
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
    if (title) score += 20; if (description) score += 20; if (hasViewport) score += 15;
    if (ogPresent) score += 20; if (h1Count === 1) score += 15; if (canonical) score += 10;
    const seo = { title, description, og_title: ogTitle, og_image: ogImage, canonical, has_viewport: hasViewport, h1_count: h1Count, og_present: ogPresent, score };
    const performance = {
      status: res.status, ttfb_ms: ttfb, https: url.startsWith("https://"),
      hsts: !!h.get("strict-transport-security"), csp: !!h.get("content-security-policy"),
      compressed: /gzip|br|deflate/.test(h.get("content-encoding") || ""),
    };
    return { seo, performance };
  } catch (e: any) {
    return { performance: { error: e?.message || "inacessível" } };
  }
}

// Gera uma URL de captura AO VIVO (thum.io) com cache-bust — força uma prévia nova
// do estado atual do site. Substitui o screenshot pré-capturado (que ficava estático).
function freshShotUrl(url: string, v: number, w = 900, h = 560) {
  const target = url + (url.includes("?") ? "&" : "?") + "vitrine=1&cb=" + v;
  return `https://image.thum.io/get/width/${w}/crop/${h}/wait/2/noanimate/${target}`;
}

export async function POST(req: Request) {
  const admin = createAdminClient();
  const { slug } = (await req.json().catch(() => ({}))) as { slug?: string };

  let query = admin.from("saas_products").select("id,slug,domain,vercel_url,social");
  if (slug) query = query.eq("slug", slug);
  const { data: products } = await query;
  const list = products || [];
  const shotV = Date.now();

  // re-scan em paralelo (limitado pelo timeout individual) e grava social atualizado
  const results = await Promise.allSettled(
    list.map(async (p: any) => {
      const url = p.vercel_url || (p.domain ? `https://${p.domain}` : null);
      const scanned = url ? await scan(url) : {};
      // shot_url passa a apontar para uma captura AO VIVO recém-gerada (cache-bust por shotV),
      // garantindo que "Atualizar" mostre a imagem atual de cada SaaS.
      const shot_url = url ? freshShotUrl(url, shotV) : (p.social?.shot_url ?? null);
      const social = { ...(p.social || {}), ...scanned, shot_v: shotV, shot_url };
      await admin.from("saas_products").update({ social }).eq("id", p.id);
      return p.slug;
    }),
  );
  const ok = results.filter((r) => r.status === "fulfilled").length;
  return NextResponse.json({ ok: true, updated: ok, total: list.length, shot_v: shotV });
}
