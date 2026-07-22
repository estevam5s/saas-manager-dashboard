import { NextResponse } from "next/server";

import { createAdminClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

// IA da vitrine — gera uma análise persuasiva do produto (modelo Nvidia via OpenRouter).
export async function POST(req: Request) {
  const key = process.env.OPENROUTER_API_KEY;
  const model = process.env.OPENROUTER_MODEL || "nvidia/nemotron-3-super-120b-a12b:free";
  if (!key) return NextResponse.json({ error: "IA não configurada." }, { status: 503 });

  const { slug } = await req.json().catch(() => ({}));
  if (!slug) return NextResponse.json({ error: "slug ausente" }, { status: 400 });

  const admin = createAdminClient();
  const { data: p } = await admin
    .from("saas_products")
    .select("name,description,category,status,monthly_price,yearly_price,clients,social")
    .eq("slug", slug)
    .maybeSingle();
  if (!p) return NextResponse.json({ error: "produto não encontrado" }, { status: 404 });

  const features: string[] = Array.isArray(p.social?.features) ? p.social.features : [];
  const ctx = [
    `Nome: ${p.name}`,
    `Categoria: ${p.category ?? "—"}`,
    `Descrição: ${p.social?.vitrine_description || p.description || "—"}`,
    `Funcionalidades: ${features.join(", ") || "—"}`,
    p.monthly_price ? `Preço mensal: R$ ${p.monthly_price}` : "Gratuito",
    p.clients ? `Clientes ativos: ${p.clients}` : "",
  ]
    .filter(Boolean)
    .join("\n");

  const prompt = `Você é um especialista em marketing de produtos SaaS no Brasil. Com base nos dados abaixo, escreva uma análise PERSUASIVA e honesta em português do Brasil para CONVENCER um novo cliente a experimentar o produto.

DADOS DO PRODUTO:
${ctx}

Responda em JSON válido (apenas o JSON, sem markdown), no formato:
{
  "resumo": "1 frase de impacto sobre o valor do produto",
  "para_quem": ["perfil 1", "perfil 2", "perfil 3"],
  "diferenciais": ["diferencial 1", "diferencial 2", "diferencial 3"],
  "por_que_agora": "1-2 frases sobre por que vale começar hoje",
  "nota_expectativa": "número de 0 a 100 representando o quanto o produto tende a atender às expectativas"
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
        temperature: 0.7,
        max_tokens: 800,
      }),
      signal: AbortSignal.timeout(55000),
    });
    if (!res.ok) {
      const t = await res.text();
      return NextResponse.json({ error: `IA indisponível (${res.status})`, detail: t.slice(0, 200) }, { status: 502 });
    }
    const data = await res.json();
    const content: string = data.choices?.[0]?.message?.content ?? "";
    // extrai o primeiro bloco JSON
    const match = content.match(/\{[\s\S]*\}/);
    let parsed: Record<string, unknown> | null = null;
    if (match) {
      try {
        parsed = JSON.parse(match[0]);
      } catch {
        parsed = null;
      }
    }
    if (!parsed) return NextResponse.json({ raw: content }, { status: 200 });
    return NextResponse.json({ analysis: parsed, model });
  } catch (e) {
    return NextResponse.json({ error: "Falha ao consultar a IA.", detail: String(e).slice(0, 160) }, { status: 502 });
  }
}
