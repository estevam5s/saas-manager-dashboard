"use client";

import * as React from "react";

import Link from "next/link";
import { ArrowUpRight, Eye, Search, Star } from "lucide-react";

import { Badge } from "@/components/ui/badge";

import { SiteShot } from "./site-shot";

const brl = (v: number) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 }).format(v || 0);

type Product = any;

export function VitrineCatalog({ products }: { products: Product[] }) {
  const categories = React.useMemo(() => ["Todos", ...Array.from(new Set(products.map((p) => p.category).filter(Boolean)))], [products]);
  const [cat, setCat] = React.useState("Todos");
  const [q, setQ] = React.useState("");

  const term = q.trim().toLowerCase();
  const filtered = products.filter((p) => {
    const okCat = cat === "Todos" || p.category === cat;
    const okTerm =
      !term ||
      (p.name ?? "").toLowerCase().includes(term) ||
      (p.description ?? "").toLowerCase().includes(term) ||
      (p.social?.vitrine_description ?? "").toLowerCase().includes(term) ||
      (p.category ?? "").toLowerCase().includes(term);
    return okCat && okTerm;
  });

  const priceLabel = (p: Product) =>
    p.social?.vitrine_price || (Number(p.monthly_price) > 0 ? `a partir de ${brl(Number(p.monthly_price))}/mês` : "Gratuito");
  const desc = (p: Product) => p.social?.vitrine_description || p.description;

  return (
    <>
      {/* busca por nome */}
      <div className="mx-auto mb-6 max-w-md">
        <div className="relative">
          <Search className="text-muted-foreground absolute left-3 top-1/2 size-4 -translate-y-1/2" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Buscar por nome, categoria ou descrição…"
            className="border-input bg-card focus:border-primary h-11 w-full rounded-full border pl-10 pr-4 text-sm outline-none transition-colors"
          />
        </div>
      </div>

      {/* filtro por categoria */}
      <div className="mb-8 flex flex-wrap justify-center gap-2">
        {categories.map((c) => (
          <button
            key={c}
            onClick={() => setCat(c)}
            className={`cursor-pointer rounded-full border px-4 py-1.5 text-sm font-medium transition-colors ${
              cat === c ? "bg-primary text-primary-foreground border-primary" : "bg-card text-muted-foreground hover:text-foreground"
            }`}
          >
            {c}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
        {filtered.map((p) => {
          const url = p.vercel_url || (p.domain ? `https://${p.domain}` : null);
          const featured = !!p.social?.vitrine_featured;
          return (
            <Link key={p.slug} href={`/vitrine/${p.slug}`} className="group relative flex flex-col overflow-hidden rounded-2xl border bg-card transition-all hover:-translate-y-1 hover:shadow-lg hover:shadow-primary/5">
              {featured && (
                <span className="bg-primary text-primary-foreground absolute right-3 top-3 z-10 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold shadow">
                  <Star className="size-3 fill-current" /> Destaque
                </span>
              )}
              <div className="bg-muted relative aspect-[16/10] overflow-hidden border-b">
                <SiteShot
                  url={url}
                  name={p.name}
                  shot={p.social?.shot_url}
                  logo={p.image_url}
                  v={p.social?.shot_v}
                  w={900}
                  h={560}
                  className="size-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
                />
                {p.image_url && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={p.image_url} alt="" className="absolute bottom-3 left-3 size-10 rounded-lg border bg-background object-contain p-1 shadow" />
                )}
              </div>
              <div className="flex flex-1 flex-col p-5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-semibold">{p.name}</h3>
                  {p.category && <Badge variant="secondary" className="shrink-0 text-[10px]">{p.category}</Badge>}
                </div>
                {p.social?.vitrine_tagline && <p className="text-primary mt-0.5 text-xs font-medium">{p.social.vitrine_tagline}</p>}
                <p className="text-muted-foreground mt-1 line-clamp-2 flex-1 text-sm">{desc(p)}</p>

                {/* planos do sistema */}
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {Number(p.monthly_price) > 0 && (
                    <span className="rounded-md border bg-muted/40 px-2 py-0.5 text-[11px]">
                      Mensal <b>{brl(Number(p.monthly_price))}</b>
                    </span>
                  )}
                  {Number(p.yearly_price) > 0 && (
                    <span className="rounded-md border bg-muted/40 px-2 py-0.5 text-[11px]">
                      Anual <b>{brl(Number(p.yearly_price))}</b>
                    </span>
                  )}
                  {Number(p.lifetime_price) > 0 && (
                    <span className="rounded-md border bg-muted/40 px-2 py-0.5 text-[11px]">
                      Vitalício <b>{brl(Number(p.lifetime_price))}</b>
                    </span>
                  )}
                  {Number(p.monthly_price) === 0 && Number(p.lifetime_price) === 0 && (
                    <span className="rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[11px] text-emerald-500">
                      Gratuito
                    </span>
                  )}
                </div>

                <div className="mt-3 flex items-center justify-between border-t pt-3">
                  <span className="text-muted-foreground inline-flex items-center gap-3 text-[11px]">
                    {typeof p.views === "number" && (
                      <span className="inline-flex items-center gap-1"><Eye className="size-3" /> {p.views.toLocaleString("pt-BR")}</span>
                    )}
                    {p.status && (
                      <span className={`inline-flex items-center gap-1 ${p.status === "ativo" ? "text-emerald-500" : ""}`}>
                        <span className={`size-1.5 rounded-full ${p.status === "ativo" ? "bg-emerald-500" : "bg-muted-foreground"}`} />
                        {p.status}
                      </span>
                    )}
                  </span>
                  <span className="text-primary inline-flex items-center gap-1 text-sm font-medium group-hover:underline">Ver mais <ArrowUpRight className="size-3.5" /></span>
                </div>
              </div>
            </Link>
          );
        })}
      </div>
      {filtered.length === 0 && <p className="text-muted-foreground mt-8 text-center">Nenhum produto encontrado.</p>}
    </>
  );
}
