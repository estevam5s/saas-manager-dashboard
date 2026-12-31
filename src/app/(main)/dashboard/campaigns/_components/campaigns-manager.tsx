"use client";

import { useMemo, useState } from "react";

import { Check, Copy, ExternalLink, Loader2, Plus, RefreshCw, Search } from "lucide-react";
import { toast } from "sonner";

import { Bloco, Faixas, Grade, Numero, Rosca, Selo, type TomSelo, Topo } from "@/components/bento";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";

type Product = {
  slug: string;
  name: string;
  category: string | null;
  status: string;
  vercel_url: string | null;
  supabase_ref: string | null;
  monthly_revenue: number | null;
  clients: number | null;
};
type Campaign = {
  id: string;
  saas_slug: string | null;
  name: string;
  objective: string;
  status: string;
  meta_campaign_id: string | null;
  destination_url: string | null;
  daily_budget_cents: number;
  total_spend_cents: number;
  results: number;
  revenue_cents: number;
};

const brl = (c: number) => (c / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

const TOM: Record<string, TomSelo> = {
  rascunho: "neutro",
  pendente: "atencao",
  pausada: "atencao",
  ativa: "bom",
  arquivada: "neutro",
};
const STATUS_LABEL: Record<string, string> = {
  rascunho: "Rascunho",
  pendente: "À espera do Claude",
  pausada: "Pausada",
  ativa: "Ativa",
  arquivada: "Arquivada",
};

export function CampaignsManager({
  products,
  campaigns: initial,
  utmTemplate,
}: {
  products: Product[];
  campaigns: Campaign[];
  utmTemplate: string;
}) {
  const [campaigns, setCampaigns] = useState<Campaign[]>(initial);
  const [q, setQ] = useState("");
  const [onlyWith, setOnlyWith] = useState(false);
  const [creating, setCreating] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const byS = useMemo(() => {
    const m: Record<string, Campaign[]> = {};
    for (const c of campaigns) {
      const k = c.saas_slug || "—";
      (m[k] ||= []).push(c);
    }
    return m;
  }, [campaigns]);

  const totals = useMemo(
    () =>
      campaigns.reduce(
        (a, c) => ({
          spend: a.spend + (c.total_spend_cents || 0),
          revenue: a.revenue + (c.revenue_cents || 0),
          results: a.results + (c.results || 0),
        }),
        { spend: 0, revenue: 0, results: 0 },
      ),
    [campaigns],
  );
  const roas = totals.spend > 0 ? totals.revenue / totals.spend : 0;

  const filtered = useMemo(() => {
    const t = q.trim().toLowerCase();
    return products.filter((p) => {
      if (onlyWith && !byS[p.slug]?.length) return false;
      if (!t) return true;
      return (
        p.name.toLowerCase().includes(t) ||
        p.slug.toLowerCase().includes(t) ||
        (p.category ?? "").toLowerCase().includes(t)
      );
    });
  }, [products, q, onlyWith, byS]);

  async function refresh() {
    const r = await fetch("/api/campaigns");
    if (r.ok) {
      const d = await r.json();
      setCampaigns(d.campaigns || []);
    }
  }
  async function createDraft(slug: string) {
    setCreating(slug);
    const r = await fetch("/api/campaigns", { method: "POST", body: JSON.stringify({ saas_slug: slug }) }).catch(
      () => null,
    );
    setCreating(null);
    if (r?.ok) {
      toast.success("Rascunho criado");
      void refresh();
    } else {
      const d = await r?.json().catch(() => ({}));
      toast.error(d?.error || "O rascunho não foi criado");
    }
  }
  async function setStatus(id: string, status: string) {
    const r = await fetch("/api/campaigns", { method: "PATCH", body: JSON.stringify({ id, status }) });
    if (r.ok) {
      setCampaigns((cs) => cs.map((c) => (c.id === id ? { ...c, status } : c)));
    } else {
      const d = await r.json().catch(() => ({}));
      toast.error(d.error || "Erro");
    }
  }

  const mais = Object.entries(byS)
    .map(([k, cs]) => ({
      nome: products.find((p) => p.slug === k)?.name ?? k,
      valor: cs.reduce((a, c) => a + (c.total_spend_cents || 0), 0) / 100,
    }))
    .sort((a, b) => b.valor - a.valor);

  return (
    <div className="flex flex-col gap-3">
      <Topo
        titulo="Campanhas"
        texto="Anúncios no Meta de cada sistema, com o retorno medido pela UTMify. Nada vai ao ar sem a sua aprovação."
      >
        <Button variant="outline" onClick={refresh}>
          <RefreshCw className="size-4" /> Atualizar
        </Button>
      </Topo>

      <Grade>
        <Numero
          tom="cor"
          rotulo="Gasto"
          valor={totals.spend / 100}
          formato="brl"
          nota={`${campaigns.length} campanhas`}
        />
        <Numero rotulo="Receita atribuída" valor={totals.revenue / 100} formato="brl" nota="Medida pela UTMify" />
        <Bloco titulo="Situação" className="lg:row-span-2">
          <Rosca
            centro="campanhas"
            dados={Object.entries(STATUS_LABEL).map(([k, nome]) => ({
              nome,
              valor: campaigns.filter((c) => c.status === k).length,
            }))}
          />
        </Bloco>
        <Bloco titulo="Gasto por sistema" className="lg:row-span-2">
          <Faixas formato="brl" dados={mais} cor="var(--bt-cor2)" vazio="Nenhuma campanha ainda." />
        </Bloco>
        <Numero
          rotulo="Contatos gerados"
          valor={totals.results}
          nota={totals.results ? `${brl(Math.round(totals.spend / totals.results))} por contato` : "Nenhum até agora"}
        />
        <Numero
          rotulo="Retorno sobre o gasto"
          valor={totals.spend ? roas : "sem gasto"}
          formato="x"
          nota={totals.spend ? "Receita dividida pelo gasto" : undefined}
        />
      </Grade>

      <Bloco titulo="Como uma campanha nasce">
        <ol className="grid gap-4 text-sm sm:grid-cols-3">
          {[
            ["Peça ao Claude", "“Prepara campanha para” e o nome do sistema. Ele usa a skill meta-utmify-campaigns."],
            ["Confira o rascunho", "A campanha é criada parada, com o rastreio abaixo, e aparece nesta tela."],
            ["Aprove", "Só depois do seu sim ela é publicada no Meta."],
          ].map(([t, d], i) => (
            <li key={t} className="flex gap-3">
              <span className="grid size-7 shrink-0 place-items-center rounded-full bg-[var(--bt-cor)] font-mono text-[13px] text-[color:var(--bt-sobre)]">
                {i + 1}
              </span>
              <span>
                <b className="font-medium">{t}</b>
                <span className="mt-0.5 block text-[13px] text-muted-foreground">{d}</span>
              </span>
            </li>
          ))}
        </ol>
        <div className="mt-4 flex items-center gap-2">
          <code className="min-w-0 flex-1 truncate rounded-xl bg-muted px-3 py-2 font-mono text-[12px]">
            {utmTemplate}
          </code>
          <Button
            variant="outline"
            onClick={() => {
              void navigator.clipboard.writeText(utmTemplate);
              setCopied(true);
              setTimeout(() => setCopied(false), 1500);
            }}
          >
            {copied ? <Check className="size-4" /> : <Copy className="size-4" />}{" "}
            {copied ? "Copiado" : "Copiar rastreio"}
          </Button>
        </div>
      </Bloco>

      {/* Filtros */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="text-muted-foreground absolute left-3 top-1/2 size-4 -translate-y-1/2" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar sistema" className="pl-9" />
        </div>
        <Button variant={onlyWith ? "default" : "outline"} size="sm" onClick={() => setOnlyWith((v) => !v)}>
          Só com campanha
        </Button>
        <span className="text-muted-foreground text-xs">
          {filtered.length} de {products.length} sistemas
        </span>
      </div>

      {/* Lista de SaaS + campanhas */}
      <div className="space-y-3">
        {filtered.map((p) => {
          const cs = byS[p.slug] || [];
          const spent = cs.reduce((a, c) => a + (c.total_spend_cents || 0), 0);
          return (
            <Card key={p.slug} className="overflow-hidden">
              <CardContent className="flex flex-wrap items-center gap-3 py-4">
                <div className="min-w-0 basis-full sm:flex-1 sm:basis-0">
                  <div className="flex items-center gap-2">
                    <span className="truncate font-medium">{p.name}</span>
                    {p.category && <Selo>{p.category}</Selo>}
                  </div>
                  <div className="text-muted-foreground mt-0.5 flex flex-wrap items-center gap-x-3 text-[13px]">
                    {p.vercel_url && (
                      <a
                        href={p.vercel_url}
                        target="_blank"
                        rel="noreferrer"
                        className="hover:text-foreground flex items-center gap-1"
                      >
                        {p.vercel_url.replace("https://", "")} <ExternalLink className="size-3" />
                      </a>
                    )}
                    {p.supabase_ref && <span>Supabase: {p.supabase_ref}</span>}
                    {p.clients != null && <span>{p.clients} clientes</span>}
                  </div>
                </div>
                <div className="mr-auto sm:mr-0 sm:text-right">
                  <p className="text-muted-foreground text-xs">
                    {cs.length} campanha{cs.length === 1 ? "" : "s"}
                  </p>
                  <p className="text-sm font-semibold">{brl(spent)}</p>
                </div>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => createDraft(p.slug)}
                  disabled={creating === p.slug}
                >
                  {creating === p.slug ? <Loader2 className="size-3.5 animate-spin" /> : <Plus className="size-3.5" />}{" "}
                  Rascunho
                </Button>
              </CardContent>

              {cs.length > 0 && (
                <div className="border-t">
                  {cs.map((c) => (
                    <div
                      key={c.id}
                      className="flex flex-wrap items-center gap-3 border-b px-4 py-3 text-sm last:border-b-0"
                    >
                      <div className="min-w-0 basis-full sm:flex-1 sm:basis-0">
                        <p className="truncate">{c.name}</p>
                        <p className="text-muted-foreground text-[13px]">
                          {[
                            c.objective,
                            c.destination_url?.replace("https://", ""),
                            c.meta_campaign_id ? `id ${c.meta_campaign_id}` : "ainda fora do Meta",
                          ]
                            .filter(Boolean)
                            .join(", ")}
                        </p>
                      </div>
                      <Selo tom={TOM[c.status]}>{STATUS_LABEL[c.status] || c.status}</Selo>
                      <div className="text-xs sm:text-right">
                        <p className="text-muted-foreground">dia {brl(c.daily_budget_cents)}</p>
                        <p className="font-medium">gasto {brl(c.total_spend_cents)}</p>
                      </div>
                      <div className="text-xs sm:text-right">
                        <p className="text-muted-foreground">{c.results} contatos</p>
                        <p className="text-[color:var(--bt-tinta)]">{brl(c.revenue_cents)}</p>
                      </div>
                      <NativeSelect
                        value={c.status}
                        onChange={(e) => setStatus(c.id, e.target.value)}
                        className="w-32 text-xs"
                      >
                        <option value="rascunho">Rascunho</option>
                        <option value="pendente">Pendente</option>
                        <option value="pausada">Pausada</option>
                        <option value="ativa">Ativa</option>
                        <option value="arquivada">Arquivada</option>
                      </NativeSelect>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          );
        })}
      </div>
    </div>
  );
}
