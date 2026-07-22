"use client";

import * as React from "react";
import { Rocket, Sparkles, Clock } from "lucide-react";

type Item = { name: string; category: string; description: string; eta: string };

export function UpcomingSaas() {
  const [items, setItems] = React.useState<Item[]>([]);
  const [meta, setMeta] = React.useState<{ per_day: number; day: number } | null>(null);

  React.useEffect(() => {
    fetch("/api/public/upcoming")
      .then((r) => r.json())
      .then((d) => { setItems(d.items || []); setMeta({ per_day: d.per_day, day: d.day }); })
      .catch(() => {});
  }, []);

  if (!items.length) return null;

  return (
    <section id="em-breve" className="scroll-mt-20 border-t bg-gradient-to-b from-transparent to-primary/[0.03]">
      <div className="mx-auto max-w-7xl px-4 py-16">
        <div className="mx-auto max-w-2xl text-center">
          <span className="text-primary inline-flex items-center gap-1.5 rounded-full border bg-card px-3 py-1 text-xs font-semibold">
            <Rocket className="size-3.5" /> Roadmap com IA
          </span>
          <h2 className="mt-4 text-2xl font-bold tracking-tight sm:text-3xl">Em breve na vitrine</h2>
          <p className="text-muted-foreground mt-2 text-sm">
            A IA analisa o portfólio atual e projeta os próximos SaaS.{" "}
            {meta && <><b className="text-foreground">{meta.per_day} novos por dia</b> — {items.length} já no radar.</>}
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {items.map((it, i) => (
            <div
              key={it.name}
              className="group bg-card relative flex flex-col overflow-hidden rounded-2xl border p-5 transition-all hover:-translate-y-1 hover:border-primary/40 hover:shadow-lg"
              style={{ animation: "fadeUp .5s ease-out both", animationDelay: `${(i % 8) * 40}ms` }}
            >
              <div className="mb-3 flex items-center justify-between">
                <span className="bg-primary/10 text-primary inline-flex size-10 items-center justify-center rounded-xl text-sm font-bold">
                  {it.name.charAt(0)}
                </span>
                <span className="text-muted-foreground inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium">
                  <Clock className="size-3" /> {it.eta}
                </span>
              </div>
              <p className="font-semibold">{it.name}</p>
              <p className="text-muted-foreground text-[11px]">{it.category}</p>
              <p className="text-foreground/80 mt-2 line-clamp-3 text-xs leading-relaxed">{it.description}</p>
              <span className="text-primary mt-3 inline-flex items-center gap-1 text-[11px] font-medium">
                <Sparkles className="size-3" /> Projetado por IA
              </span>
            </div>
          ))}
        </div>
      </div>
      <style>{`@keyframes fadeUp { from { opacity:0; transform: translateY(12px) } to { opacity:1; transform:none } }`}</style>
    </section>
  );
}
