import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { fmtBRL, fmtNum } from "@/lib/saas-metrics";
import { getAllSaasMetrics } from "@/lib/saas-metrics-server";

import { RefreshMetricsButton } from "./refresh-metrics-button";

export const dynamic = "force-dynamic";

// Tabela por sistema com o que o Trilho leu na Stripe.
export async function SaasMetricsTable() {
  const { products } = await getAllSaasMetrics();
  const rows = [...products].sort((a, b) => b.metrics.mrr - a.metrics.mrr);

  const ultimaData = products
    .map((p) => p.lidoEm ?? "")
    .sort()
    .at(-1);
  const ultima = ultimaData
    ? new Date(ultimaData).toLocaleString("pt-BR", {
        dateStyle: "short",
        timeStyle: "short",
        timeZone: "America/Sao_Paulo",
      })
    : "";

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <CardTitle>Stripe por sistema</CardTitle>
            <CardDescription>
              {ultima ? `Lido pelo Trilho em ${ultima}. ` : ""}Cada sistema tem a própria conta na Stripe.
            </CardDescription>
          </div>
          <RefreshMetricsButton />
        </div>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Produto</TableHead>
                <TableHead className="text-right">MRR</TableHead>
                <TableHead className="text-right">ARR</TableHead>
                <TableHead className="text-right">Assinantes</TableHead>
                <TableHead className="text-right">Em teste</TableHead>
                <TableHead className="text-right">Cancelados</TableHead>
                <TableHead className="text-right">Cadastrados</TableHead>
                <TableHead className="text-right">Recebido</TableHead>
                <TableHead>Planos</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((p) => (
                <TableRow key={p.id}>
                  <TableCell>
                    <Link href={`/dashboard/products/${p.slug}`} className="font-medium hover:underline">
                      {p.name}
                    </Link>
                    {!p.hasKey && (
                      <Badge variant="outline" className="ml-2 text-[10px]">
                        sem conta
                      </Badge>
                    )}
                    {p.metrics.error && <span className="ml-2 text-[10px] text-destructive">{p.metrics.error}</span>}
                  </TableCell>
                  <TableCell className="text-right font-medium tabular-nums">{fmtBRL(p.metrics.mrr)}</TableCell>
                  <TableCell className="text-right tabular-nums">{fmtBRL(p.metrics.arr)}</TableCell>
                  <TableCell className="text-right tabular-nums">{fmtNum(p.metrics.active)}</TableCell>
                  <TableCell className="text-right tabular-nums">{fmtNum(p.metrics.trialing)}</TableCell>
                  <TableCell className="text-right tabular-nums">{fmtNum(p.metrics.canceled)}</TableCell>
                  <TableCell className="text-right tabular-nums">{fmtNum(p.cadastrados)}</TableCell>
                  <TableCell className="text-right tabular-nums">{fmtBRL(p.recebido)}</TableCell>
                  <TableCell>
                    {p.planos.length === 0 ? (
                      <span className="text-muted-foreground text-xs">sem planos</span>
                    ) : (
                      <div className="flex flex-wrap gap-1">
                        {p.planos.map((b) => (
                          <Badge key={b.nome} variant="secondary">
                            {b.nome} {fmtBRL(b.mensal ?? b.anual ?? b.vitalicio ?? 0)}
                          </Badge>
                        ))}
                      </div>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}
