import { Activity, TrendingDown } from "lucide-react";

import { FeatureGate } from "@/components/feature-gate";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { createClient } from "@/lib/supabase/server";

const pct = (n: number, d: number) => (d > 0 ? Math.round((n / d) * 100) : 0);

// Funis de ativação + indicador de churn — recurso do plano Crescimento+.
// Dados 100% per-tenant (saas_products do próprio usuário).
export async function GrowthInsights({
  planSlug,
  isAdmin = false,
}: {
  planSlug: string | null | undefined;
  isAdmin?: boolean;
}) {
  const supabase = await createClient();
  const { data } = await supabase.from("saas_products").select("status,clients").neq("status", "arquivado");
  const list = data ?? [];

  const total = list.length;
  const ativos = list.filter((p) => p.status === "ativo").length;
  const comClientes = list.filter((p) => Number(p.clients || 0) > 0).length;
  const clientes = list.reduce((s, p) => s + Number(p.clients || 0), 0);
  const inativos = list.filter((p) => p.status === "pausado" || p.status === "desenvolvimento").length;
  const churn = pct(inativos, total);

  const funnel = [
    { label: "Produtos cadastrados", value: total, ref: total },
    { label: "Produtos ativos", value: ativos, ref: total },
    { label: "Com clientes", value: comClientes, ref: total },
    { label: "Clientes totais", value: clientes, ref: Math.max(clientes, 1) },
  ];

  return (
    <FeatureGate feature="funnels" planSlug={planSlug} isAdmin={isAdmin} title="Funis de ativação e churn">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Activity className="size-4" /> Funil de ativação
            </CardTitle>
            <CardDescription>Da carteira de produtos até clientes ativos</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            {funnel.map((s, i) => {
              const width = i === 0 ? 100 : pct(s.value, funnel[0].ref || 1);
              return (
                <div key={s.label} className="space-y-1">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">{s.label}</span>
                    <span className="font-medium tabular-nums">{s.value}</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-primary"
                      style={{ width: `${Math.min(100, i === 3 ? 100 : width)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <TrendingDown className="size-4" /> Indicador de churn
            </CardTitle>
            <CardDescription>Produtos inativos / pausados</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col items-center gap-2 py-4">
            <div className="font-medium text-4xl tabular-nums">{churn}%</div>
            <Badge variant={churn > 30 ? "destructive" : churn > 0 ? "secondary" : "default"}>
              {inativos} de {total} inativos
            </Badge>
            <p className="mt-1 text-center text-muted-foreground text-xs">
              {churn === 0 ? "Carteira saudável" : "Reative produtos pausados para reduzir o churn."}
            </p>
          </CardContent>
        </Card>
      </div>
    </FeatureGate>
  );
}
