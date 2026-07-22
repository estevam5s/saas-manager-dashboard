import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { getAllSaasMetrics } from "@/lib/saas-metrics-server";
import { fmtBRL, fmtNum } from "@/lib/saas-metrics";
import { RefreshMetricsButton } from "./refresh-metrics-button";

export const dynamic = "force-dynamic";

// Tabela por SaaS com métricas REAIS da Stripe (MRR/ARR/clientes/planos/churn).
export async function SaasMetricsTable() {
  const { products } = await getAllSaasMetrics();
  const rows = [...products].sort((a, b) => b.metrics.mrr - a.metrics.mrr);

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <CardTitle>Métricas por SaaS (Stripe ao vivo)</CardTitle>
            <CardDescription>MRR, ARR, clientes, trials e planos de cada produto — filtrados por app na conta Stripe.</CardDescription>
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
                <TableHead className="text-right">Clientes</TableHead>
                <TableHead className="text-right">Trial</TableHead>
                <TableHead className="text-right">Cancel.</TableHead>
                <TableHead className="text-right">ARPU</TableHead>
                <TableHead className="text-right">LTV</TableHead>
                <TableHead>Planos</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((p) => (
                <TableRow key={p.id}>
                  <TableCell>
                    <Link href={`/dashboard/products/${p.slug}`} className="font-medium hover:underline">{p.name}</Link>
                    {!p.hasKey && <Badge variant="outline" className="ml-2 text-[10px]">sem chave</Badge>}
                    {p.metrics.error && <span className="text-destructive ml-2 text-[10px]">{p.metrics.error}</span>}
                  </TableCell>
                  <TableCell className="text-right tabular-nums font-medium">{fmtBRL(p.metrics.mrr)}</TableCell>
                  <TableCell className="text-right tabular-nums">{fmtBRL(p.metrics.arr)}</TableCell>
                  <TableCell className="text-right tabular-nums">{fmtNum(p.metrics.customers)}</TableCell>
                  <TableCell className="text-right tabular-nums">{fmtNum(p.metrics.trialing)}</TableCell>
                  <TableCell className="text-right tabular-nums">{fmtNum(p.metrics.canceled)}</TableCell>
                  <TableCell className="text-right tabular-nums">{fmtBRL(p.metrics.arpu)}</TableCell>
                  <TableCell className="text-right tabular-nums">{fmtBRL(p.metrics.ltv)}</TableCell>
                  <TableCell>
                    {p.metrics.byPlan.length === 0 ? (
                      <span className="text-muted-foreground text-xs">—</span>
                    ) : (
                      <div className="flex flex-wrap gap-1">
                        {p.metrics.byPlan.map((b) => (
                          <Badge key={b.plan} variant="secondary" className="text-[10px] capitalize">{b.plan}: {b.count}</Badge>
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
