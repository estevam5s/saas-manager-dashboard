import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { createClient } from "@/lib/supabase/server";

const num = (v: number) => new Intl.NumberFormat("pt-BR").format(v || 0);

export async function SaasActivity() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("saas_products")
    .select("name,clients")
    .neq("status", "arquivado")
    .order("clients", { ascending: false });

  const list = (data ?? []).filter((p) => Number(p.clients || 0) > 0);
  const totalAll = (data ?? []).reduce((s, p) => s + Number(p.clients || 0), 0);
  const max = Math.max(1, ...list.map((p) => Number(p.clients || 0)));

  return (
    <Card>
      <CardHeader>
        <CardTitle>Atividade dos clientes</CardTitle>
        <CardDescription>
          Clientes ativos por plataforma · {num(totalAll)} no total (dados reais de cada SaaS)
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {list.map((p) => (
          <div key={p.name} className="flex flex-col gap-1">
            <div className="flex items-center justify-between text-sm">
              <span className="font-medium">{p.name}</span>
              <span className="text-muted-foreground tabular-nums">{num(Number(p.clients || 0))}</span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-600"
                style={{ width: `${Math.max(3, (Number(p.clients || 0) / max) * 100)}%` }}
              />
            </div>
          </div>
        ))}
        {list.length === 0 && (
          <p className="py-6 text-center text-muted-foreground text-sm">
            Sem clientes ainda. Use “Atualizar métricas” em Produtos para puxar os dados de cada SaaS.
          </p>
        )}
      </CardContent>
    </Card>
  );
}
