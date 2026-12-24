import { ArrowDownRight, ArrowUpRight, DollarSign, TrendingUp, Wallet } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { createClient } from "@/lib/supabase/server";

const brl = (v: number) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(v || 0);

export async function SaasFinanceOverview() {
  const supabase = await createClient();
  const [{ data: products }, { data: finances }] = await Promise.all([
    supabase
      .from("saas_products")
      .select("id,name,monthly_revenue,monthly_cost,clients")
      .neq("status", "arquivado")
      .order("sort_order"),
    supabase
      .from("saas_finances")
      .select("type,category,description,amount,date,product_id")
      .order("date", { ascending: false })
      .limit(20),
  ]);

  const list = products ?? [];
  const revenue = list.reduce((s, p) => s + Number(p.monthly_revenue || 0), 0);
  const cost = list.reduce((s, p) => s + Number(p.monthly_cost || 0), 0);
  const profit = revenue - cost;
  const margin = revenue > 0 ? (profit / revenue) * 100 : 0;

  const productName = (id: string) => list.find((p) => p.id === id)?.name ?? "—";

  const kpis = [
    { icon: DollarSign, label: "Receita mensal", value: brl(revenue), hint: "Soma de todos os SaaS" },
    { icon: ArrowDownRight, label: "Custos mensais", value: brl(cost), hint: "Infra, APIs, ferramentas" },
    { icon: Wallet, label: "Lucro líquido", value: brl(profit), hint: `Margem ${margin.toFixed(1)}%` },
    { icon: TrendingUp, label: "Projeção anual", value: brl(profit * 12), hint: "Lucro × 12 meses" },
  ];

  return (
    <div className="flex flex-col gap-4 md:gap-6">
      <div className="space-y-1">
        <h1 className="text-3xl tracking-tight">Financeiro do ecossistema</h1>
        <p className="text-muted-foreground text-sm">Receita, custos e lucro consolidados de todos os SaaS</p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((k) => (
          <Card key={k.label}>
            <CardHeader>
              <CardTitle>
                <div className="flex size-7 items-center justify-center rounded-lg border bg-muted text-muted-foreground">
                  <k.icon className="size-4" />
                </div>
              </CardTitle>
              <CardDescription>{k.label}</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-1">
              <div className="font-medium text-2xl tabular-nums tracking-tight">{k.value}</div>
              <p className="text-muted-foreground text-sm">{k.hint}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Resultado por produto</CardTitle>
          <CardDescription>Receita, custo e lucro mensal de cada SaaS</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Produto</TableHead>
                <TableHead className="text-right">Receita</TableHead>
                <TableHead className="text-right">Custo</TableHead>
                <TableHead className="text-right">Lucro</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {list.map((p) => {
                const lucro = Number(p.monthly_revenue || 0) - Number(p.monthly_cost || 0);
                return (
                  <TableRow key={p.id}>
                    <TableCell className="font-medium">{p.name}</TableCell>
                    <TableCell className="text-right tabular-nums">{brl(Number(p.monthly_revenue || 0))}</TableCell>
                    <TableCell className="text-right tabular-nums">{brl(Number(p.monthly_cost || 0))}</TableCell>
                    <TableCell className="text-right tabular-nums">
                      <Badge variant={lucro >= 0 ? "default" : "destructive"}>{brl(lucro)}</Badge>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Lançamentos recentes</CardTitle>
          <CardDescription>Receitas, despesas e investimentos registrados</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Data</TableHead>
                <TableHead>Produto</TableHead>
                <TableHead>Descrição</TableHead>
                <TableHead>Tipo</TableHead>
                <TableHead className="text-right">Valor</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(finances ?? []).map((f, i) => (
                <TableRow key={i}>
                  <TableCell className="text-muted-foreground">
                    {new Date(f.date).toLocaleDateString("pt-BR")}
                  </TableCell>
                  <TableCell>{productName(f.product_id)}</TableCell>
                  <TableCell>{f.description ?? f.category ?? "—"}</TableCell>
                  <TableCell>
                    <Badge variant={f.type === "receita" ? "default" : "outline"}>
                      {f.type === "receita" ? (
                        <ArrowUpRight className="size-3" />
                      ) : (
                        <ArrowDownRight className="size-3" />
                      )}
                      {f.type}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{brl(Number(f.amount || 0))}</TableCell>
                </TableRow>
              ))}
              {(finances ?? []).length === 0 && (
                <TableRow>
                  <TableCell colSpan={5} className="text-center text-muted-foreground">
                    Nenhum lançamento ainda.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
