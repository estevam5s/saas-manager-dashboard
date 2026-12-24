import { CreditCard, DollarSign, MessageSquare, Users } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { createClient } from "@/lib/supabase/server";

const brl = (v: number) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(v || 0);
const num = (v: number) => new Intl.NumberFormat("pt-BR").format(v || 0);

export async function SaasCrm() {
  const supabase = await createClient();
  const [{ data: profiles }, { data: subs }, { data: messages }, { data: products }] = await Promise.all([
    supabase.from("profiles").select("id,name,email,role,created_at").order("created_at", { ascending: false }),
    supabase.from("subscriptions").select("user_id,plan_slug,status"),
    supabase
      .from("contact_messages")
      .select("name,email,subject,message,status,created_at")
      .order("created_at", { ascending: false })
      .limit(10),
    supabase.from("saas_products").select("monthly_revenue").neq("status", "arquivado"),
  ]);

  const customers = (profiles ?? []).filter((p) => p.role !== "admin");
  const activeSubs = (subs ?? []).filter((s) => ["active", "trialing"].includes(s.status)).length;
  const mrr = (products ?? []).reduce((s, p) => s + Number(p.monthly_revenue || 0), 0);
  const thisMonth = customers.filter(
    (c) => c.created_at && new Date(c.created_at).getMonth() === new Date().getMonth(),
  ).length;

  const kpis = [
    { icon: Users, label: "Leads / Clientes", value: num(customers.length), hint: `${thisMonth} novos este mês` },
    { icon: CreditCard, label: "Assinaturas ativas", value: num(activeSubs), hint: "active + trialing" },
    { icon: MessageSquare, label: "Mensagens de contato", value: num((messages ?? []).length), hint: "recentes" },
    { icon: DollarSign, label: "MRR", value: brl(mrr), hint: "receita recorrente" },
  ];

  const subBy = new Map((subs ?? []).map((s) => [s.user_id, s]));

  return (
    <div className="flex flex-col gap-4 md:gap-6">
      <div className="space-y-1">
        <h1 className="text-2xl tracking-tight">CRM</h1>
        <p className="text-muted-foreground text-sm">Relacionamento com clientes e leads do ecossistema</p>
      </div>

      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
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

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Leads recentes (contato)</CardTitle>
            <CardDescription>Mensagens recebidas pelo formulário</CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Contato</TableHead>
                  <TableHead>Assunto</TableHead>
                  <TableHead>Quando</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(messages ?? []).map((m, i) => (
                  <TableRow key={i}>
                    <TableCell>
                      <div className="font-medium">{m.name || "—"}</div>
                      <div className="text-muted-foreground text-xs">{m.email}</div>
                    </TableCell>
                    <TableCell className="text-muted-foreground">{m.subject || "—"}</TableCell>
                    <TableCell className="text-muted-foreground">
                      {new Date(m.created_at).toLocaleDateString("pt-BR")}
                    </TableCell>
                  </TableRow>
                ))}
                {(messages ?? []).length === 0 && (
                  <TableRow>
                    <TableCell colSpan={3} className="text-center text-muted-foreground">
                      Nenhum lead ainda.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Clientes</CardTitle>
            <CardDescription>Contas e plano atual</CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Cliente</TableHead>
                  <TableHead>Plano</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {customers.slice(0, 10).map((c) => {
                  const s = subBy.get(c.id);
                  return (
                    <TableRow key={c.id}>
                      <TableCell>
                        <div className="font-medium">{c.name || "—"}</div>
                        <div className="text-muted-foreground text-xs">{c.email}</div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">{s?.plan_slug ?? "gratuito"}</Badge>
                      </TableCell>
                      <TableCell className="text-muted-foreground">{s?.status ?? "—"}</TableCell>
                    </TableRow>
                  );
                })}
                {customers.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={3} className="text-center text-muted-foreground">
                      Nenhum cliente ainda.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
