"use client";

import { useState } from "react";

import { Loader2, Sparkles, Target, Zap } from "lucide-react";

import { Button } from "@/components/ui/button";

type Analysis = {
  resumo?: string;
  para_quem?: string[];
  diferenciais?: string[];
  por_que_agora?: string;
  nota_expectativa?: string | number;
};

export function AiPitch({ slug, name }: { slug: string; name: string }) {
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<Analysis | null>(null);
  const [raw, setRaw] = useState<string | null>(null);
  const [err, setErr] = useState("");

  async function analyze() {
    setLoading(true);
    setErr("");
    setData(null);
    setRaw(null);
    try {
      const res = await fetch("/api/public/ai-analysis", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErr(json.error || "IA indisponível no momento.");
      } else if (json.analysis) {
        setData(json.analysis);
      } else if (json.raw) {
        setRaw(json.raw);
      }
    } catch {
      setErr("Não foi possível consultar a IA.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mt-8 overflow-hidden rounded-2xl border bg-gradient-to-br from-primary/5 to-transparent">
      <div className="flex flex-col gap-3 p-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <span className="bg-primary/10 text-primary grid size-10 shrink-0 place-items-center rounded-xl">
            <Sparkles className="size-5" />
          </span>
          <div>
            <h2 className="font-semibold">Análise inteligente com IA</h2>
            <p className="text-muted-foreground text-sm">
              Deixe a IA (modelo Nvidia) avaliar o {name} e mostrar por que ele pode ser ideal para você.
            </p>
          </div>
        </div>
        <Button onClick={analyze} disabled={loading} className="shrink-0">
          {loading ? <Loader2 className="size-4 animate-spin" /> : <Sparkles className="size-4" />}
          {loading ? "Analisando…" : data || raw ? "Analisar de novo" : "Analisar com IA"}
        </Button>
      </div>

      {err && <div className="border-t px-6 py-4 text-sm text-amber-500">{err}</div>}

      {raw && <div className="text-muted-foreground border-t px-6 py-4 text-sm whitespace-pre-wrap">{raw}</div>}

      {data && (
        <div className="grid gap-4 border-t p-6 sm:grid-cols-2">
          {data.resumo && (
            <div className="sm:col-span-2">
              <p className="text-lg font-medium">“{data.resumo}”</p>
              {data.nota_expectativa != null && (
                <div className="mt-3 flex items-center gap-3">
                  <div className="bg-muted h-2 flex-1 overflow-hidden rounded-full">
                    <div
                      className="bg-primary h-full rounded-full transition-all"
                      style={{ width: `${Math.min(100, Number(data.nota_expectativa) || 0)}%` }}
                    />
                  </div>
                  <span className="text-sm font-semibold">{Number(data.nota_expectativa) || 0}% de aderência</span>
                </div>
              )}
            </div>
          )}
          {data.para_quem && data.para_quem.length > 0 && (
            <div className="rounded-xl border bg-card p-4">
              <div className="text-primary mb-2 flex items-center gap-2 text-sm font-semibold">
                <Target className="size-4" /> Para quem é
              </div>
              <ul className="space-y-1 text-sm">
                {data.para_quem.map((x, i) => (
                  <li key={i} className="text-muted-foreground">
                    • {x}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {data.diferenciais && data.diferenciais.length > 0 && (
            <div className="rounded-xl border bg-card p-4">
              <div className="text-primary mb-2 flex items-center gap-2 text-sm font-semibold">
                <Zap className="size-4" /> Diferenciais
              </div>
              <ul className="space-y-1 text-sm">
                {data.diferenciais.map((x, i) => (
                  <li key={i} className="text-muted-foreground">
                    • {x}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {data.por_que_agora && (
            <div className="bg-primary/5 sm:col-span-2 rounded-xl border p-4 text-sm">
              <span className="font-semibold">Por que começar agora: </span>
              <span className="text-muted-foreground">{data.por_que_agora}</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
