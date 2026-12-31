"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

import Link from "next/link";

import { Code2, Download, ExternalLink, Loader2, RefreshCw, Search, Terminal } from "lucide-react";
import { toast } from "sonner";

import { Bloco, Faixas, Grade, Numero, Selo, Topo } from "@/components/bento";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { brl } from "@/lib/formatos";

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
      toast.error(e.message || "Não consegui ler os sistemas.");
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
      if (!res.ok) throw new Error("O GitHub não entregou o código. Confira o repositório e o token.");
      const blob = await res.blob();
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `${slug}-source.zip`;
      a.click();
      URL.revokeObjectURL(a.href);
      toast.success(`Código de ${slug} baixado`);
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setDownloading(null);
    }
  }

  const t = overview?.totals;
  const areas = Object.entries(overview?.byCategory ?? {})
    .sort((a, b) => b[1] - a[1])
    .map(([nome, valor]) => ({ nome, valor }));

  return (
    <div className="flex flex-col gap-3">
      <Topo
        titulo="Console Admin"
        texto="Todos os sistemas de uma vez: números, endereço, repositório e o código-fonte para baixar."
      >
        <Button variant="outline" onClick={load} disabled={loading}>
          {loading ? <Loader2 className="size-4 animate-spin" /> : <RefreshCw className="size-4" />} Atualizar
        </Button>
        <Button asChild>
          <Link href="/dashboard/cli">
            <Terminal className="size-4" /> Usar no terminal
          </Link>
        </Button>
      </Topo>

      <Grade>
        <Numero
          tom="cor"
          rotulo="Sistemas"
          valor={t?.saas ?? "lendo"}
          nota={`${overview?.byStatus?.ativo ?? 0} ativos`}
        />
        <Numero
          rotulo="Assinantes"
          valor={t?.clients ?? "lendo"}
          nota={`${t?.admins ?? 0} administradores no Saastra`}
        />
        <Bloco titulo="Por área" className="lg:row-span-2">
          <Faixas dados={areas} cor="var(--bt-cor2)" limite={7} vazio={loading ? "Lendo os sistemas." : "Sem dados."} />
        </Bloco>
        <Bloco titulo="Maiores receitas" nota="Por mês" className="lg:row-span-2">
          <Faixas
            formato="brl"
            vazio={loading ? "Lendo a receita." : "Nenhuma receita recorrente hoje."}
            dados={[...items]
              .filter((i) => i.mrr > 0)
              .sort((a, b) => b.mrr - a.mrr)
              .map((i) => ({ nome: i.name, valor: i.mrr, href: `/dashboard/products/${i.slug}` }))}
          />
        </Bloco>
        <Numero rotulo="Receita por mês" valor={t?.mrr ?? "lendo"} formato="brl" />
        <Numero
          tom={(t?.lucro ?? 0) < 0 ? "escuro" : "claro"}
          rotulo="Sobra por mês"
          valor={t?.lucro ?? "lendo"}
          formato="brl"
          nota={t ? `Custos de ${brl(t.monthlyCost)}` : undefined}
        />
      </Grade>

      <Bloco
        titulo="Todos os sistemas"
        nota={`${filtered.length} de ${items.length}`}
        acao={
          <div className="relative w-full sm:w-64">
            <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Nome, área ou apelido"
              aria-label="Buscar sistema"
              className="pl-9"
            />
          </div>
        }
      >
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Sistema</TableHead>
                <TableHead>Área</TableHead>
                <TableHead>Situação</TableHead>
                <TableHead className="text-right">Por mês</TableHead>
                <TableHead className="text-right">Assinantes</TableHead>
                <TableHead className="text-right">Chaves no cofre</TableHead>
                <TableHead className="text-right">
                  <span className="sr-only">Ações</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((p) => (
                <TableRow key={p.slug}>
                  <TableCell>
                    <Link href={`/dashboard/products/${p.slug}`} className="font-medium hover:underline">
                      {p.name}
                    </Link>
                    <div className="font-mono text-[12px] text-muted-foreground">{p.slug}</div>
                  </TableCell>
                  <TableCell className="text-muted-foreground">{p.category || "Outros"}</TableCell>
                  <TableCell>
                    <Selo tom={p.status === "ativo" ? "bom" : p.status === "pausado" ? "atencao" : "neutro"}>
                      {p.status}
                    </Selo>
                  </TableCell>
                  <TableCell className="text-right font-mono tabular-nums">{brl(p.mrr)}</TableCell>
                  <TableCell className="text-right font-mono tabular-nums">{p.clients || 0}</TableCell>
                  <TableCell className="text-right font-mono tabular-nums">{p.env_count}</TableCell>
                  <TableCell>
                    <div className="flex items-center justify-end gap-1">
                      {p.url && (
                        <Button asChild size="icon" variant="ghost" title="Abrir o site">
                          <a href={p.url} target="_blank" rel="noreferrer" aria-label={`Abrir ${p.name}`}>
                            <ExternalLink className="size-4" />
                          </a>
                        </Button>
                      )}
                      {p.repo && (
                        <Button asChild size="icon" variant="ghost" title="Abrir no GitHub">
                          <a
                            href={p.repo}
                            target="_blank"
                            rel="noreferrer"
                            aria-label={`Código de ${p.name} no GitHub`}
                          >
                            <Code2 className="size-4" />
                          </a>
                        </Button>
                      )}
                      {p.has_repo && (
                        <Button
                          size="icon"
                          variant="ghost"
                          title="Baixar o código"
                          aria-label={`Baixar o código de ${p.name}`}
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
                    </div>
                  </TableCell>
                </TableRow>
              ))}
              {!filtered.length && (
                <TableRow>
                  <TableCell colSpan={7} className="py-12 text-center text-muted-foreground">
                    {loading ? "Lendo os sistemas e a receita de cada conta." : "Nenhum sistema encontrado."}
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </Bloco>
    </div>
  );
}
