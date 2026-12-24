"use client";

import { useMemo, useState } from "react";

import { useRouter } from "next/navigation";
import {
  Megaphone, DollarSign, Target, TrendingUp, Sparkles, Plus, Copy, Check,
  ExternalLink, RefreshCw, Search, Loader2,
} from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";

type Product = {
  slug: string; name: string; category: string | null; status: string;
  vercel_url: string | null; supabase_ref: string | null; monthly_revenue: number | null; clients: number | null;
};
type Campaign = {
  id: string; saas_slug: string | null; name: string; objective: string; status: string;
  meta_campaign_id: string | null; destination_url: string | null; daily_budget_cents: number;
  total_spend_cents: number; results: number; revenue_cents: number;
};

const brl = (c: number) => (c / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

const STATUS: Record<string, string> = {
  rascunho: "bg-muted text-muted-foreground",
  pendente: "bg-amber-500/15 text-amber-500",
  pausada: "bg-orange-500/15 text-orange-500",
  ativa: "bg-emerald-500/15 text-emerald-500",
  arquivada: "bg-muted text-muted-foreground/60",
};
const STATUS_LABEL: Record<string, string> = {
  rascunho: "Rascunho", pendente: "Pendente (Claude)", pausada: "Pausada", ativa: "Ativa", arquivada: "Arquivada",
};

export function CampaignsManager({
  products, campaigns: initial, utmTemplate,
}: {
  products: Product[]; campaigns: Campaign[]; utmTemplate: string;
}) {
  const router = useRouter();
  const [campaigns, setCampaigns] = useState<Campaign[]>(initial);
  const [q, setQ] = useState("");
  const [onlyWith, setOnlyWith] = useState(false);
  const [creating, setCreating] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const byS = useMemo(() => {
    const m: Record<string, Campaign[]> = {};
    for (const c of campaigns) { const k = c.saas_slug || "—"; (m[k] ||= []).push(c); }
    return m;
  }, [campaigns]);

  const totals = useMemo(() => campaigns.reduce(
    (a, c) => ({
      spend: a.spend + (c.total_spend_cents || 0),
      revenue: a.revenue + (c.revenue_cents || 0),
      results: a.results + (c.results || 0),
    }),
    { spend: 0, revenue: 0, results: 0 },
  ), [campaigns]);
  const roas = totals.spend > 0 ? totals.revenue / totals.spend : 0;

  const filtered = useMemo(() => {
    const t = q.trim().toLowerCase();
    return products.filter((p) => {
      if (onlyWith && !(byS[p.slug]?.length)) return false;
      if (!t) return true;
      return p.name.toLowerCase().includes(t) || p.slug.toLowerCase().includes(t) || (p.category ?? "").toLowerCase().includes(t);
    });
  }, [products, q, onlyWith, byS]);

  async function refresh() {
    const r = await fetch("/api/campaigns");
    if (r.ok) { const d = await r.json(); setCampaigns(d.campaigns || []); }
  }
  async function createDraft(slug: string) {
    setCreating(slug);
    const r = await fetch("/api/campaigns", { method: "POST", body: JSON.stringify({ saas_slug: slug }) });
    setCreating(null);
    if (r.ok) { toast.success("Rascunho de campanha criado"); refresh(); }
    else { const d = await r.json().catch(() => ({})); toast.error(d.error || "Erro ao criar"); }
  }
  async function setStatus(id: string, status: string) {
    const r = await fetch("/api/campaigns", { method: "PATCH", body: JSON.stringify({ id, status }) });
    if (r.ok) { setCampaigns((cs) => cs.map((c) => (c.id === id ? { ...c, status } : c))); }
    else { const d = await r.json().catch(() => ({})); toast.error(d.error || "Erro"); }
  }

  const cards = [
    { label: "Gasto total", value: brl(totals.spend), icon: DollarSign },
    { label: "Receita atribuída (UTMify)", value: brl(totals.revenue), icon: TrendingUp },
    { label: "Leads", value: totals.results, icon: Target },
    { label: "ROAS", value: roas ? `${roas.toFixed(2)}x` : "—", icon: Sparkles },
  ];

  return (
    <div className="flex flex-col gap-4 md:gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight">
            <Megaphone className="size-6" /> Campanhas
          </h1>
          <p className="text-muted-foreground text-sm">
            Gestão de tráfego Meta + UTMify de cada SaaS. O Claude cria e otimiza — nada é publicado sem sua aprovação.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={refresh}><RefreshCw className="size-4" /> Atualizar</Button>
      </div>

      {/* Totais */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {cards.map((c) => (
          <Card key={c.label}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-muted-foreground text-xs font-medium">{c.label}</CardTitle>
              <c.icon className="text-muted-foreground size-4" />
            </CardHeader>
            <CardContent><p className="text-2xl font-bold">{c.value}</p></CardContent>
          </Card>
        ))}
      </div>

      {/* Automação */}
      <Card className="border-primary/20 bg-primary/[0.03]">
        <CardContent className="flex items-start gap-3 pt-6">
          <Sparkles className="text-primary mt-0.5 size-5 shrink-0" />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium">Automação Claude — skill <code className="text-primary">meta-utmify-campaigns</code></p>
            <p className="text-muted-foreground mt-1 text-xs leading-relaxed">
              Diga ao Claude <b>“sobe campanha para &lt;SaaS&gt;”</b>. Ele configura a UTMify (script + webhook Stripe),
              cria a campanha Meta em <b>rascunho</b> (Leads → Site com os UTMs abaixo), registra aqui e sincroniza o gasto.
              Publicar exige sua confirmação.
            </p>
            <div className="mt-3 flex items-center gap-2">
              <code className="bg-background/60 text-muted-foreground min-w-0 flex-1 truncate rounded px-2 py-1 text-[11px]">{utmTemplate}</code>
              <Button variant="outline" size="sm" onClick={() => { navigator.clipboard.writeText(utmTemplate); setCopied(true); setTimeout(() => setCopied(false), 1500); }}>
                {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />} UTM
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Filtros */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="text-muted-foreground absolute left-3 top-1/2 size-4 -translate-y-1/2" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar SaaS…" className="pl-9" />
        </div>
        <Button variant={onlyWith ? "default" : "outline"} size="sm" onClick={() => setOnlyWith((v) => !v)}>
          Só com campanha
        </Button>
        <span className="text-muted-foreground text-xs">{filtered.length} de {products.length} SaaS</span>
      </div>

      {/* Lista de SaaS + campanhas */}
      <div className="space-y-3">
        {filtered.map((p) => {
          const cs = byS[p.slug] || [];
          const spent = cs.reduce((a, c) => a + (c.total_spend_cents || 0), 0);
          return (
            <Card key={p.slug} className="overflow-hidden">
              <CardContent className="flex flex-wrap items-center gap-3 py-4">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="truncate font-medium">{p.name}</span>
                    {p.category && <Badge variant="outline" className="text-[10px]">{p.category}</Badge>}
                  </div>
                  <div className="text-muted-foreground mt-0.5 flex flex-wrap items-center gap-x-3 text-[11px]">
                    {p.vercel_url && (
                      <a href={p.vercel_url} target="_blank" rel="noreferrer" className="hover:text-foreground flex items-center gap-1">
                        {p.vercel_url.replace("https://", "")} <ExternalLink className="size-3" />
                      </a>
                    )}
                    {p.supabase_ref && <span>Supabase: {p.supabase_ref}</span>}
                    {p.clients != null && <span>{p.clients} clientes</span>}
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-muted-foreground text-xs">{cs.length} campanha{cs.length === 1 ? "" : "s"}</p>
                  <p className="text-sm font-semibold">{brl(spent)}</p>
                </div>
                <Button size="sm" variant="secondary" onClick={() => createDraft(p.slug)} disabled={creating === p.slug}>
                  {creating === p.slug ? <Loader2 className="size-3.5 animate-spin" /> : <Plus className="size-3.5" />} Rascunho
                </Button>
              </CardContent>

              {cs.length > 0 && (
                <div className="border-t">
                  {cs.map((c) => (
                    <div key={c.id} className="flex flex-wrap items-center gap-3 border-b px-4 py-3 text-sm last:border-b-0">
                      <div className="min-w-0 flex-1">
                        <p className="truncate">{c.name}</p>
                        <p className="text-muted-foreground text-[11px]">
                          {c.objective} · {c.destination_url?.replace("https://", "")} · {c.meta_campaign_id ? `id ${c.meta_campaign_id}` : "sem id (rascunho)"}
                        </p>
                      </div>
                      <Badge className={STATUS[c.status] || STATUS.rascunho}>{STATUS_LABEL[c.status] || c.status}</Badge>
                      <div className="text-right text-xs">
                        <p className="text-muted-foreground">dia {brl(c.daily_budget_cents)}</p>
                        <p className="font-medium">gasto {brl(c.total_spend_cents)}</p>
                      </div>
                      <div className="text-right text-xs">
                        <p className="text-muted-foreground">{c.results} leads</p>
                        <p className="text-emerald-500">{brl(c.revenue_cents)}</p>
                      </div>
                      <NativeSelect value={c.status} onChange={(e) => setStatus(c.id, e.target.value)} className="w-32 text-xs">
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
