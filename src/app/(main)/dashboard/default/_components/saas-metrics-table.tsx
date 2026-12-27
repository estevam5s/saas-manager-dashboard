"use client";

import * as React from "react";

import Link from "next/link";

import { ArrowDown, ArrowUp, Search } from "lucide-react";

import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { SistemaPainel } from "@/lib/painel-server";
import { fmtBRL, fmtNum } from "@/lib/saas-metrics";
import { cn } from "@/lib/utils";

import { RefreshMetricsButton } from "./refresh-metrics-button";

type Coluna = {
  k: string;
  nome: string;
  v: (s: SistemaPainel) => number | string;
  ver: (s: SistemaPainel) => React.ReactNode;
};
const vazio = <span className="text-muted-foreground">sem dado</span>;
const pct = (v?: number | null) => (v == null ? vazio : `${v.toLocaleString("pt-BR", { maximumFractionDigits: 2 })}%`);
const corDia = (v: number) => (v >= 99.5 ? "bg-emerald-600" : v >= 95 ? "bg-amber-500" : "bg-red-600");

const COLUNAS: Coluna[] = [
  { k: "up", nome: "30 dias", v: (s) => s.estado.up30 ?? -1, ver: (s) => pct(s.estado.up30) },
  {
    k: "ms",
    nome: "Resposta",
    v: (s) => s.estado.ms ?? 9e9,
    ver: (s) => (s.estado.ms == null ? vazio : `${fmtNum(s.estado.ms)} ms`),
  },
  {
    k: "ssl",
    nome: "Certificado",
    v: (s) => s.sslDias ?? 9e9,
    ver: (s) => (s.sslDias == null ? vazio : `${s.sslDias} dias`),
  },
  {
    k: "mrr",
    nome: "Por mês",
    v: (s) => s.stripe?.mrr ?? -1,
    ver: (s) => (s.stripe ? fmtBRL(s.stripe.mrr ?? 0) : vazio),
  },
  {
    k: "ativas",
    nome: "Pagando",
    v: (s) => s.stripe?.ativas ?? -1,
    ver: (s) => (s.stripe ? fmtNum(s.stripe.ativas ?? 0) : vazio),
  },
  {
    k: "cad",
    nome: "Cadastros",
    v: (s) => s.stripe?.clientes ?? -1,
    ver: (s) => (s.stripe ? fmtNum(s.stripe.clientes ?? 0) : vazio),
  },
  {
    k: "aud",
    nome: "Auditoria",
    v: (s) => s.nota ?? "Z",
    ver: (s) => s.nota ?? <span className="text-muted-foreground">falta</span>,
  },
];

/** Uma linha por sistema: operação (Portal) e assinaturas (Stripe, pelo Trilho). */
export function SaasMetricsTable({
  sistemas,
  lidoEm,
  admin,
}: {
  sistemas: SistemaPainel[];
  lidoEm: string | null;
  admin: boolean;
}) {
  const [busca, setBusca] = React.useState("");
  const [ordem, setOrdem] = React.useState<{ k: string; desce: boolean }>({ k: "nome", desce: false });
  const termo = busca.trim().toLowerCase();
  const col = COLUNAS.find((c) => c.k === ordem.k);
  const linhas = sistemas
    .filter((s) => !termo || `${s.nome} ${s.area} ${s.host}`.toLowerCase().includes(termo))
    .sort((a, b) => {
      const x = col ? col.v(a) : a.nome;
      const y = col ? col.v(b) : b.nome;
      const r = typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y), "pt-BR");
      return ordem.desce ? -r : r;
    });
  const cabeca = (k: string, nome: string, dir = true) => (
    <TableHead
      key={k}
      className={dir ? "text-right" : ""}
      aria-sort={ordem.k === k ? (ordem.desce ? "descending" : "ascending") : undefined}
    >
      <button
        type="button"
        onClick={() => setOrdem({ k, desce: ordem.k === k ? !ordem.desce : false })}
        className={cn(
          "inline-flex min-h-9 items-center gap-1 hover:text-foreground",
          ordem.k === k && "text-foreground",
        )}
      >
        {nome}
        {ordem.k === k && (ordem.desce ? <ArrowDown className="size-3" /> : <ArrowUp className="size-3" />)}
      </button>
    </TableHead>
  );
  return (
    <section className="rounded-[26px] border border-border bg-card p-5">
      <header className="mb-4 flex flex-wrap items-center gap-3">
        <div className="mr-auto">
          <h2 className="font-semibold text-[17px] tracking-tight">Todos os sistemas</h2>
          <p className="text-[13px] text-muted-foreground">
            Operação medida pelo Portal.
            {lidoEm &&
              ` Stripe lida em ${new Date(lidoEm).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short", timeZone: "America/Sao_Paulo" })}.`}
          </p>
        </div>
        <div className="relative">
          <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <Input
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar sistema"
            aria-label="Buscar sistema"
            className="w-56 pl-9"
          />
        </div>
        {admin && <RefreshMetricsButton />}
      </header>
      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              {cabeca("nome", "Sistema", false)}
              <TableHead>Dia a dia</TableHead>
              {COLUNAS.map((c) => cabeca(c.k, c.nome))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {linhas.map((s) => (
              <TableRow key={s.slug}>
                <TableCell>
                  <Link
                    href={`/dashboard/products/${s.slug}`}
                    className="flex items-center gap-2.5 font-medium hover:underline"
                  >
                    <span
                      className={cn(
                        "size-2 shrink-0 rounded-full",
                        s.estado.online == null
                          ? "bg-muted-foreground/40"
                          : s.estado.online
                            ? "bg-emerald-600"
                            : "bg-red-600",
                      )}
                      title={s.estado.online == null ? "Sem medição" : s.estado.online ? "No ar" : "Fora do ar"}
                    />
                    {s.nome}
                  </Link>
                </TableCell>
                <TableCell>
                  <span className="flex h-5 gap-0.5">
                    {(s.estado.dias ?? []).map(([d, up]) => (
                      <i key={d} title={`${d}: ${up}%`} className={cn("w-1.5 rounded-sm", corDia(up))} />
                    ))}
                  </span>
                </TableCell>
                {COLUNAS.map((c) => (
                  <TableCell key={c.k} className="text-right font-mono text-[13px] tabular-nums">
                    {c.ver(s)}
                  </TableCell>
                ))}
              </TableRow>
            ))}
            {linhas.length === 0 && (
              <TableRow>
                <TableCell colSpan={9} className="py-8 text-center text-muted-foreground">
                  Nenhum sistema com esse nome.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </section>
  );
}
