"use client";

import * as React from "react";
import Link from "next/link";
import { Sparkles, Loader2, ArrowUpRight, Wand2 } from "lucide-react";

type Rec = {
  slug: string;
  name: string;
  category?: string | null;
  motivo?: string;
  monthly_price: number;
  yearly_price: number;
  lifetime_price: number;
  image_url?: string | null;
  description?: string;
};

const brl = (n: number) =>
  n > 0 ? n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" }) : "Grátis";

const SUGESTOES = [
  "Preciso vender mais pelo WhatsApp",
  "Quero organizar as finanças da minha empresa",
  "Preciso de um site de agendamento para minha clínica",
  "Quero controlar o estoque e as vendas do meu negócio",
];

export function AiRecommender() {
  const [pain, setPain] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [resumo, setResumo] = React.useState<string | null>(null);
  const [recs, setRecs] = React.useState<Rec[]>([]);
  const [erro, setErro] = React.useState<string | null>(null);

  async function analisar(texto?: string) {
    const need = (texto ?? pain).trim();
    if (!need) return;
    if (texto) setPain(texto);
    setLoading(true);
    setErro(null);
    setResumo(null);
    setRecs([]);
    try {
      const res = await fetch("/api/public/ai-recommend", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pain: need }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErro(data.error || "Não foi possível analisar agora.");
        return;
      }
      setResumo(data.resumo || null);
      setRecs(data.recomendacoes || []);
    } catch {
      setErro("Falha ao conectar com a IA. Tente novamente.");
    } finally {
      setLoading(false);
    }
  }

  function priceLabel(r: Rec) {
    if (r.monthly_price > 0) return `${brl(r.monthly_price)}/mês`;
    if (r.lifetime_price > 0) return `${brl(r.lifetime_price)} único`;
    if (r.yearly_price > 0) return `${brl(r.yearly_price)}/ano`;
    return "Grátis";
  }

  return (
    <section className="border-y bg-gradient-to-b from-primary/[0.04] to-transparent">
      <div className="mx-auto max-w-5xl px-4 py-16">
        <div className="mx-auto max-w-2xl text-center">
          <span className="text-primary inline-flex items-center gap-1.5 rounded-full border bg-card px-3 py-1 text-xs font-semibold">
            <Sparkles className="size-3.5" /> Consultor com IA
          </span>
          <h2 className="mt-4 text-2xl font-bold tracking-tight sm:text-3xl">
            Qual é a sua dor? A IA encontra o SaaS ideal.
          </h2>
          <p className="text-muted-foreground mt-2 text-sm">
            Descreva o seu problema ou objetivo. A IA analisa o catálogo e recomenda os sistemas que
            melhor resolvem — com o preço de cada um.
          </p>
        </div>

        <div className="mx-auto mt-8 max-w-2xl">
          <div className="bg-card rounded-2xl border p-2 shadow-sm">
            <textarea
              value={pain}
              onChange={(e) => setPain(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) analisar(); }}
              rows={3}
              placeholder="Ex.: tenho uma barbearia e perco clientes por não ter agendamento online…"
              className="w-full resize-none bg-transparent px-3 py-2.5 text-sm outline-none placeholder:text-muted-foreground"
            />
            <div className="flex items-center justify-between gap-2 px-1 pb-1">
              <span className="text-muted-foreground text-[11px]">⌘/Ctrl + Enter para analisar</span>
              <button
                onClick={() => analisar()}
                disabled={loading || !pain.trim()}
                className="bg-primary text-primary-foreground inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-opacity hover:opacity-90 disabled:opacity-50"
              >
                {loading ? <Loader2 className="size-4 animate-spin" /> : <Wand2 className="size-4" />}
                {loading ? "Analisando…" : "Analisar com IA"}
              </button>
            </div>
          </div>

          {!resumo && !loading && (
            <div className="mt-3 flex flex-wrap justify-center gap-2">
              {SUGESTOES.map((s) => (
                <button
                  key={s}
                  onClick={() => analisar(s)}
                  className="text-muted-foreground hover:text-foreground hover:border-primary/40 rounded-full border bg-card px-3 py-1.5 text-xs transition-colors"
                >
                  {s}
                </button>
              ))}
            </div>
          )}
        </div>

        {erro && <p className="mt-4 text-center text-sm text-red-500">{erro}</p>}

        {resumo && (
          <div className="mx-auto mt-8 max-w-3xl">
            <p className="text-muted-foreground mb-4 text-center text-sm">
              <Sparkles className="text-primary mr-1 inline size-3.5" /> {resumo}
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              {recs.map((r, i) => (
                <Link
                  key={r.slug}
                  href={`/vitrine/${r.slug}`}
                  className="group bg-card hover:border-primary/40 flex gap-3 rounded-2xl border p-3 transition-all hover:-translate-y-0.5 hover:shadow-md"
                >
                  <div className="bg-muted relative size-20 shrink-0 overflow-hidden rounded-xl border">
                    {r.image_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={r.image_url} alt={r.name} className="size-full object-cover object-top" loading="lazy" />
                    ) : (
                      <div className="from-primary/15 to-background flex size-full items-center justify-center bg-gradient-to-br text-xs font-semibold">
                        {r.name.charAt(0)}
                      </div>
                    )}
                    <span className="bg-primary text-primary-foreground absolute left-1 top-1 rounded-full px-1.5 text-[10px] font-bold">
                      #{i + 1}
                    </span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate font-semibold">{r.name}</p>
                      <ArrowUpRight className="text-muted-foreground group-hover:text-primary size-4 shrink-0" />
                    </div>
                    {r.category && <p className="text-muted-foreground text-[11px]">{r.category}</p>}
                    {r.motivo && <p className="mt-1 line-clamp-2 text-xs text-foreground/80">{r.motivo}</p>}
                    <p className="text-primary mt-1.5 text-sm font-semibold">{priceLabel(r)}</p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
