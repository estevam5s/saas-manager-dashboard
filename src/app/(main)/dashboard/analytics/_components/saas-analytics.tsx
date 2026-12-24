import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { createClient } from "@/lib/supabase/server";

const brl = (v: number) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(v || 0);
const num = (v: number) => new Intl.NumberFormat("pt-BR").format(v || 0);

export async function SaasAnalytics() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("saas_products")
    .select("name,category,status,clients,monthly_revenue,monthly_cost")
    .neq("status", "arquivado")
    .order("monthly_revenue", { ascending: false });

  const list = data ?? [];
  const totalClients = list.reduce((s, p) => s + Number(p.clients || 0), 0);
  const totalRevenue = list.reduce((s, p) => s + Number(p.monthly_revenue || 0), 0);
  const maxRevenue = Math.max(1, ...list.map((p) => Number(p.monthly_revenue || 0)));
  const maxClients = Math.max(1, ...list.map((p) => Number(p.clients || 0)));

  // Distribuição por categoria
  const byCategory = new Map<string, { count: number; clients: number; revenue: number }>();
  for (const p of list) {
    const c = p.category ?? "Outros";
    const cur = byCategory.get(c) ?? { count: 0, clients: 0, revenue: 0 };
    cur.count += 1;
    cur.clients += Number(p.clients || 0);
    cur.revenue += Number(p.monthly_revenue || 0);
    byCategory.set(c, cur);
  }
  const categories = [...byCategory.entries()].sort((a, b) => b[1].revenue - a[1].revenue);

  return (
    <div className="flex flex-col gap-4 md:gap-6">
      <div className="space-y-1">
        <h1 className="text-3xl tracking-tight">Análises</h1>
        <p className="text-muted-foreground text-sm">Comparativo de desempenho entre os SaaS do ecossistema</p>
      </div>

      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <Stat label="Produtos" value={num(list.length)} />
        <Stat label="Clientes totais" value={num(totalClients)} />
        <Stat label="MRR total" value={brl(totalRevenue)} />
        <Stat label="Ticket médio/produto" value={brl(list.length ? totalRevenue / list.length : 0)} />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Receita por produto (MRR)</CardTitle>
            <CardDescription>Comparativo de receita mensal</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            {list.map((p) => (
              <Bar
                key={p.name}
                label={p.name}
                valueLabel={brl(Number(p.monthly_revenue || 0))}
                pct={(Number(p.monthly_revenue || 0) / maxRevenue) * 100}
              />
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Clientes por produto</CardTitle>
            <CardDescription>Base de clientes por SaaS</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            {list.map((p) => (
              <Bar
                key={p.name}
                label={p.name}
                valueLabel={num(Number(p.clients || 0))}
                pct={(Number(p.clients || 0) / maxClients) * 100}
              />
            ))}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Distribuição por categoria</CardTitle>
          <CardDescription>Produtos, clientes e receita agrupados por categoria</CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map(([cat, v]) => (
            <div key={cat} className="rounded-lg border p-4">
              <div className="font-medium">{cat}</div>
              <div className="mt-1 text-muted-foreground text-sm">
                {v.count} produto(s) · {num(v.clients)} clientes
              </div>
              <div className="mt-2 font-semibold text-lg tabular-nums">{brl(v.revenue)}</div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <Card>
      <CardHeader>
        <CardDescription>{label}</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="font-medium text-2xl tabular-nums tracking-tight">{value}</div>
      </CardContent>
    </Card>
  );
}

function Bar({ label, valueLabel, pct }: { label: string; valueLabel: string; pct: number }) {
  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center justify-between text-sm">
        <span className="truncate">{label}</span>
        <span className="text-muted-foreground tabular-nums">{valueLabel}</span>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
        <div className="h-full rounded-full bg-primary" style={{ width: `${Math.max(2, pct)}%` }} />
      </div>
    </div>
  );
}
