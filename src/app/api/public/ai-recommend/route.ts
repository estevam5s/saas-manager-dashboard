import { NextResponse } from "next/server";

import { createAdminClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

// IA recomendadora da vitrine — recebe a DOR/necessidade do usuário e devolve os
// SaaS do catálogo que mais se adequam, com o motivo e o preço de cada um.
export async function POST(req: Request) {
  const key = process.env.OPENROUTER_API_KEY;
  const model = process.env.OPENROUTER_MODEL || "nvidia/nemotron-3-super-120b-a12b:free";

  const { pain } = (await req.json().catch(() => ({}))) as { pain?: string };
  const need = (pain || "").trim();
  if (!need) return NextResponse.json({ error: "Descreva sua necessidade." }, { status: 400 });

  const admin = createAdminClient();
  const { data } = await admin
    .from("saas_products")
    .select("slug,name,description,category,monthly_price,yearly_price,lifetime_price,social,status")
    .eq("status", "ativo");
  const products = (data || []) as any[];

  // catálogo compacto para a IA escolher
  const catalog = products
    .map((p) => {
      const price =
        Number(p.monthly_price) > 0 ? `R$ ${p.monthly_price}/mês`
        : Number(p.lifetime_price) > 0 ? `R$ ${p.lifetime_price} único`
        : "grátis";
      const desc = p.social?.vitrine_description || p.description || "";
      return `- slug:${p.slug} | ${p.name} | cat:${p.category || "—"} | ${price} | ${String(desc).slice(0, 120)}`;
    })
    .join("\n");

  const fallback = () => {
    // heurística simples se a IA falhar: casa por palavras da necessidade com nome/categoria/descrição
    const terms = need.toLowerCase().split(/\W+/).filter((t) => t.length > 3);
    const scored = products
      .map((p) => {
        const hay = `${p.name} ${p.category} ${p.social?.vitrine_description || p.description || ""}`.toLowerCase();
        const score = terms.reduce((s, t) => s + (hay.includes(t) ? 1 : 0), 0);
        return { p, score };
      })
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 3);
    return scored.map((x) => ({ slug: x.p.slug, motivo: "Corresponde às palavras da sua necessidade." }));
  };

  const enrich = (recs: { slug: string; motivo?: string }[]) =>
    recs
      .map((r) => {
        const p = products.find((x) => x.slug === r.slug);
        if (!p) return null;
        return {
          slug: p.slug,
          name: p.name,
          category: p.category,
          motivo: r.motivo || "",
          monthly_price: Number(p.monthly_price) || 0,
          yearly_price: Number(p.yearly_price) || 0,
          lifetime_price: Number(p.lifetime_price) || 0,
          image_url: p.social?.shot_url || null,
          description: p.social?.vitrine_description || p.description || "",
        };
      })
      .filter(Boolean)
      .slice(0, 4);

  if (!key) {
    return NextResponse.json({ resumo: "Recomendações por correspondência de palavras.", recomendacoes: enrich(fallback()) });
  }

  const prompt = `Você é um consultor de software brasileiro. O usuário descreveu a DOR/necessidade dele. Escolha, ENTRE OS SAAS DO CATÁLOGO ABAIXO (use apenas os slugs listados), os 3 que melhor resolvem o problema dele. Seja honesto: se nada encaixar bem, recomende o mais próximo.

NECESSIDADE DO USUÁRIO:
"${need}"

CATÁLOGO (slug | nome | categoria | preço | descrição):
${catalog}

Responda em JSON válido (apenas o JSON, sem markdown):
{
  "resumo": "1 frase interpretando a dor do usuário",
  "recomendacoes": [
    { "slug": "slug-exato-do-catalogo", "motivo": "por que resolve a dor dele (1 frase)" }
  ]
}`;

  try {
    const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
        "HTTP-Referer": process.env.NEXT_PUBLIC_APP_URL || "https://saas-manager-three.vercel.app",
        "X-Title": "Vitrine SaaS",
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: "system", content: "Você responde sempre com JSON válido, em português do Brasil." },
          { role: "user", content: prompt },
        ],
        temperature: 0.5,
        max_tokens: 700,
      }),
      signal: AbortSignal.timeout(55000),
    });
    if (!res.ok) return NextResponse.json({ resumo: "Recomendações por correspondência.", recomendacoes: enrich(fallback()) });
    const dataJson = await res.json();
    const content: string = dataJson.choices?.[0]?.message?.content ?? "";
    const match = content.match(/\{[\s\S]*\}/);
    const parsed = match ? JSON.parse(match[0]) : null;
    const recs = Array.isArray(parsed?.recomendacoes) ? parsed.recomendacoes : [];
    const enriched = enrich(recs);
    return NextResponse.json({
      resumo: parsed?.resumo || "Veja os SaaS que mais combinam com a sua necessidade.",
      recomendacoes: enriched.length ? enriched : enrich(fallback()),
      model,
    });
  } catch {
    return NextResponse.json({ resumo: "Recomendações por correspondência.", recomendacoes: enrich(fallback()) });
  }
}
