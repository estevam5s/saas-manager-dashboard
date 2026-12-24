import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { createClient } from "@/lib/supabase/server";

const num = (v: number) => new Intl.NumberFormat("pt-BR").format(v || 0);
const statusLabel: Record<string, string> = {
  active: "Ativo",
  trialing: "Em teste",
  past_due: "Pagamento pendente",
  canceled: "Cancelado",
};

export async function SaasUsers() {
  const supabase = await createClient();
  const [{ data: profiles }, { data: subs }, { data: plans }] = await Promise.all([
    supabase.from("profiles").select("id,email,name,role,created_at").order("created_at", { ascending: false }),
    supabase.from("subscriptions").select("user_id,plan_slug,status,billing_cycle"),
    supabase.from("plans").select("slug,name"),
  ]);

  const subByUser = new Map((subs ?? []).map((s) => [s.user_id, s]));
  const planName = (slug?: string) => (plans ?? []).find((p) => p.slug === slug)?.name ?? slug ?? "—";

  const customers = (profiles ?? []).filter((p) => p.role !== "admin");
  const admins = (profiles ?? []).filter((p) => p.role === "admin");

  // contagem por plano
  const byPlan = new Map<string, number>();
  for (const c of customers) {
    const slug = subByUser.get(c.id)?.plan_slug ?? "gratuito";
    byPlan.set(slug, (byPlan.get(slug) ?? 0) + 1);
  }

  return (
    <div className="@container/main flex flex-col gap-4 md:gap-6">
      <div className="space-y-1">
        <h1 className="text-2xl tracking-tight">Clientes</h1>
        <p className="text-muted-foreground text-sm">Contas que utilizam o Saastra, separadas por plano</p>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        <Stat label="Clientes" value={num(customers.length)} />
        {["gratuito", "essencial", "crescimento", "enterprise"].map((slug) => (
          <Stat key={slug} label={planName(slug)} value={num(byPlan.get(slug) ?? 0)} />
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Lista de clientes</CardTitle>
          <CardDescription>{customers.length} cliente(s) · {admins.length} admin(s)</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Cliente</TableHead>
                <TableHead>Plano</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Ciclo</TableHead>
                <TableHead>Cadastro</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {customers.map((c) => {
                const s = subByUser.get(c.id);
                return (
                  <TableRow key={c.id}>
                    <TableCell>
                      <div className="font-medium">{c.name || "—"}</div>
                      <div className="text-muted-foreground text-xs">{c.email}</div>
                    </TableCell>
                    <TableCell>
                      <Badge variant={s?.plan_slug && s.plan_slug !== "gratuito" ? "default" : "outline"}>
                        {planName(s?.plan_slug)}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground">{statusLabel[s?.status ?? "active"] ?? s?.status ?? "—"}</TableCell>
                    <TableCell className="text-muted-foreground">{s?.billing_cycle ?? "—"}</TableCell>
                    <TableCell className="text-muted-foreground">
                      {c.created_at ? new Date(c.created_at).toLocaleDateString("pt-BR") : "—"}
                    </TableCell>
                  </TableRow>
                );
              })}
              {customers.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5} className="text-muted-foreground text-center">
                    Nenhum cliente ainda. Os cadastros aparecem aqui.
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

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <Card>
      <CardHeader>
        <CardDescription>{label}</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-medium tabular-nums tracking-tight">{value}</div>
      </CardContent>
    </Card>
  );
}
