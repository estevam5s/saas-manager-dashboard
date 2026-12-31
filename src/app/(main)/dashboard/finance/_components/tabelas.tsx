"use client";

import { useState } from "react";

import Link from "next/link";

import { Abas, Bloco, Selo } from "@/components/bento";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { brl, dataBR } from "@/lib/formatos";
import { cn } from "@/lib/utils";

import type { Lancamento, Resultado } from "../page";

const VEZ = 15;

export function TabelasFinanceiro({
  produtos,
  lancamentos,
  total,
}: {
  produtos: Resultado[];
  lancamentos: Lancamento[];
  total: number;
}) {
  const [aba, setAba] = useState<"produtos" | "lancamentos">("produtos");
  const [quantos, setQuantos] = useState(VEZ);
  const nome = new Map(produtos.map((p) => [p.id, p.nome]));
  const ordenados = [...produtos].sort((a, b) => b.receita - b.custo - (a.receita - a.custo));
  return (
    <Bloco
      titulo={aba === "produtos" ? "Resultado por produto" : "Lançamentos"}
      nota={
        aba === "lancamentos" && total > lancamentos.length ? `Os ${lancamentos.length} mais recentes de ${total}` : undefined
      }
      acao={
        <Abas
          rotulo="Tabela"
          valor={aba}
          aoMudar={setAba}
          opcoes={[
            ["produtos", "Por produto", produtos.length],
            ["lancamentos", "Lançamentos", total],
          ]}
        />
      }
    >
      <div className="overflow-x-auto">
        {aba === "produtos" ? (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Produto</TableHead>
                <TableHead className="text-right">Receita</TableHead>
                <TableHead className="text-right">Custo</TableHead>
                <TableHead className="text-right">Sobra</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {ordenados.map((p) => (
                <TableRow key={p.id}>
                  <TableCell className="font-medium">
                    <Link href={`/dashboard/products/${p.slug}`} className="hover:underline">
                      {p.nome}
                    </Link>
                  </TableCell>
                  <TableCell className="text-right font-mono tabular-nums">{brl(p.receita)}</TableCell>
                  <TableCell className="text-right font-mono tabular-nums">{brl(p.custo)}</TableCell>
                  <TableCell className={cn("text-right font-mono tabular-nums", p.receita < p.custo && "text-destructive")}>
                    {brl(p.receita - p.custo)}
                  </TableCell>
                </TableRow>
              ))}
              {!ordenados.length && (
                <TableRow>
                  <TableCell colSpan={4} className="py-10 text-center text-muted-foreground">
                    Nenhum produto cadastrado.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Data</TableHead>
                <TableHead>Descrição</TableHead>
                <TableHead>Produto</TableHead>
                <TableHead>Tipo</TableHead>
                <TableHead className="text-right">Valor</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {lancamentos.slice(0, quantos).map((l) => (
                <TableRow key={l.id}>
                  <TableCell className="whitespace-nowrap text-muted-foreground">{dataBR(l.date)}</TableCell>
                  <TableCell className="font-medium">{l.description ?? l.category ?? "Sem descrição"}</TableCell>
                  <TableCell className="text-muted-foreground">{nome.get(l.product_id ?? "") ?? "Geral"}</TableCell>
                  <TableCell>
                    <Selo tom={l.type === "receita" ? "bom" : "lilas"}>{l.type}</Selo>
                  </TableCell>
                  <TableCell className="text-right font-mono tabular-nums">
                    {l.type === "receita" ? "" : "−"}
                    {brl(Number(l.amount || 0))}
                  </TableCell>
                </TableRow>
              ))}
              {!lancamentos.length && (
                <TableRow>
                  <TableCell colSpan={5} className="py-10 text-center text-muted-foreground">
                    Nenhum lançamento ainda.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        )}
      </div>
      {aba === "lancamentos" && lancamentos.length > quantos && (
        <Button variant="outline" className="mt-4 self-center" onClick={() => setQuantos(quantos + VEZ)}>
          Mostrar mais
        </Button>
      )}
    </Bloco>
  );
}
