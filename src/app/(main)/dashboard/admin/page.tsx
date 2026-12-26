"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

import {
  Activity,
  Boxes,
  Code2,
  Download,
  ExternalLink,
  Loader2,
  RefreshCw,
  Search,
  Terminal,
  TrendingUp,
  Users,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

type Overview = {
  totals: {
    saas: number;
    clients: number;
    mrr: number;
    monthlyRevenue: number;
    monthlyCost: number;
    lucro: number;
    admins: number;
  };
  byStatus: Record<string, number>;
  byCategory: Record<string, number>;
};

type SaasItem = {
  slug: string;
  name: string;
  category: string | null;
  status: string;
  url: string | null;
  repo: string | null;
  mrr: number;
  clients: number;
  monthly_price: number;
  env_count: number;
  has_repo: boolean;
};

const money = (n: number) =>
  "R$ " + (Number(n) || 0).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const statusVariant = (s: string): "default" | "secondary" | "destructive" | "outline" => {
  if (s === "ativo") return "default";
  if (s === "pausado") return "destructive";
  return "secondary";
};

export default function AdminConsolePage() {
  const [overview, setOverview] = useState<Overview | null>(null);
  const [items, setItems] = useState<SaasItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [downloading, setDownloading] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [ov, list] = await Promise.all([
        fetch("/api/admin/overview", { cache: "no-store" }).then((r) => r.json()),
        fetch("/api/admin/saas", { cache: "no-store" }).then((r) => r.json()),
      ]);
      if (ov?.error || list?.error) throw new Error(ov?.error || list?.error);
      setOverview(ov);
      setItems(list.items || []);
    } catch (e: any) {
      toast.error(e.message || "Falha ao carregar (você é admin?)");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const filtered = useMemo(
    () =>
      items.filter((i) => {
        const s = q.toLowerCase();
        return (
          !s || i.name.toLowerCase().includes(s) || i.slug.includes(s) || (i.category || "").toLowerCase().includes(s)
        );
      }),
    [items, q],
  );

  async function downloadSource(slug: string) {
    setDownloading(slug);
    try {
      const res = await fetch(`/api/admin/saas/${slug}/source?format=zip`, { cache: "no-store" });
      if (!res.ok) throw new Error("Falha no download (repo/token?)");
      const blob = await res.blob();
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `${slug}-source.zip`;
      a.click();
      URL.revokeObjectURL(a.href);
      toast.success(`Código-fonte de ${slug} baixado`);
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setDownloading(null);
    }
  }

  const t = overview?.totals;
  const kpis = [
    { label: "SaaS", value: t?.saas ?? "—", icon: Boxes, color: "text-violet-500" },
    { label: "Clientes", value: t?.clients ?? "—", icon: Users, color: "text-sky-500" },
    { label: "MRR", value: t ? money(t.mrr) : "—", icon: TrendingUp, color: "text-emerald-500" },
    {
      label: "Lucro/mês",
      value: t ? money(t.lucro) : "—",
      icon: Wallet,
      color: (t?.lucro ?? 0) >= 0 ? "text-emerald-500" : "text-red-500",
    },
  ];

  return (
    <div className="flex flex-col gap-6 p-4 md:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight">
            <Activity className="size-6 text-violet-500" /> Console Admin
          </h1>
          <p className="text-muted-foreground text-sm">
            Controle central de todo o ecossistema SaaS + acesso ao código-fonte.
          </p>
        </div>
        <Button variant="outline" onClick={load} disabled={loading}>
          {loading ? <Loader2 className="size-4 animate-spin" /> : <RefreshCw className="size-4" />} Atualizar
        </Button>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {kpis.map((k) => (
          <Card key={k.label}>
            <CardContent className="flex items-center gap-4 p-5">
              <span className={`bg-muted flex size-11 items-center justify-center rounded-xl ${k.color}`}>
                <k.icon className="size-5" />
              </span>
              <div>
                <p className="text-muted-foreground text-xs font-medium uppercase tracking-wide">{k.label}</p>
                <p className="text-xl font-bold">{k.value as any}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* CLI card */}
      <Card className="border-violet-500/30 bg-gradient-to-br from-violet-500/[0.06] to-transparent">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <Terminal className="size-5 text-violet-500" /> CLI <code className="text-violet-500">saas</code>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          <p className="text-muted-foreground">
            Gerencie tudo pelo terminal com login e senha — dados, métricas e código-fonte completo de cada SaaS.
          </p>
          <pre className="bg-background/70 overflow-x-auto rounded-lg border p-3 font-mono text-xs leading-relaxed">
            {`# instalar (link global, uma vez)
cd cli && npm link            # cria o comando "saas"

# usar
saas                          # login (email+senha) e menu interativo

# ou apontar para outra API:
SAAS_API_BASE=https://manager.sysresearch.com.br saas`}
          </pre>
        </CardContent>
      </Card>

      {/* Tabela de SaaS */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-3 pb-4">
          <CardTitle className="text-base">Todos os SaaS ({items.length})</CardTitle>
          <div className="relative w-full max-w-xs">
            <Search className="text-muted-foreground absolute left-3 top-1/2 size-4 -translate-y-1/2" />
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar…" className="pl-9" />
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="grid place-items-center py-16">
              <Loader2 className="text-muted-foreground size-6 animate-spin" />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-muted-foreground border-b text-left text-xs">
                    <th className="px-3 py-2 font-medium">SaaS</th>
                    <th className="px-3 py-2 font-medium">Categoria</th>
                    <th className="px-3 py-2 font-medium">Status</th>
                    <th className="px-3 py-2 text-right font-medium">MRR</th>
                    <th className="px-3 py-2 text-right font-medium">Clientes</th>
                    <th className="px-3 py-2 text-right font-medium">Env</th>
                    <th className="px-3 py-2 text-right font-medium">Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((p) => (
                    <tr key={p.slug} className="hover:bg-muted/40 border-b transition-colors">
                      <td className="px-3 py-2.5">
                        <div className="font-medium">{p.name}</div>
                        <div className="text-muted-foreground text-xs">{p.slug}</div>
                      </td>
                      <td className="text-muted-foreground px-3 py-2.5">{p.category || "—"}</td>
                      <td className="px-3 py-2.5">
                        <Badge variant={statusVariant(p.status)}>{p.status}</Badge>
                      </td>
                      <td className="px-3 py-2.5 text-right font-medium">{p.mrr ? money(p.mrr) : "—"}</td>
                      <td className="px-3 py-2.5 text-right">{p.clients || 0}</td>
                      <td className="text-muted-foreground px-3 py-2.5 text-right">{p.env_count}</td>
                      <td className="px-3 py-2.5">
                        <div className="flex items-center justify-end gap-1">
                          {p.url && (
                            <Button asChild size="icon" variant="ghost" className="size-8" title="Abrir">
                              <a href={p.url} target="_blank" rel="noreferrer">
                                <ExternalLink className="size-4" />
                              </a>
                            </Button>
                          )}
                          {p.has_repo && (
                            <Button
                              size="icon"
                              variant="ghost"
                              className="size-8"
                              title="Baixar código-fonte"
                              onClick={() => downloadSource(p.slug)}
                              disabled={downloading === p.slug}
                            >
                              {downloading === p.slug ? (
                                <Loader2 className="size-4 animate-spin" />
                              ) : (
                                <Download className="size-4" />
                              )}
                            </Button>
                          )}
                          <Button asChild size="icon" variant="ghost" className="size-8" title="Código no GitHub">
                            {p.repo ? (
                              <a href={p.repo} target="_blank" rel="noreferrer">
                                <Code2 className="size-4" />
                              </a>
                            ) : (
                              <span className="opacity-30">
                                <Code2 className="size-4" />
                              </span>
                            )}
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {filtered.length === 0 && (
                <p className="text-muted-foreground py-10 text-center text-sm">Nenhum SaaS encontrado.</p>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
