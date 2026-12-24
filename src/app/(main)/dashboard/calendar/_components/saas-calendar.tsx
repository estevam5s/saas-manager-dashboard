import { CalendarClock, Globe, ReceiptText } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { createClient } from "@/lib/supabase/server";

type Ev = { date: string; title: string; type: "dominio" | "fatura"; meta?: string };

const fmt = (d: string) => new Date(d).toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric" });
const daysTo = (d: string) => Math.ceil((new Date(d).getTime() - Date.now()) / 864e5);

export async function SaasCalendar() {
  const supabase = await createClient();
  const [{ data: products }, { data: invoices }] = await Promise.all([
    supabase
      .from("saas_products")
      .select("name,domain,domain_renewal_date")
      .neq("status", "arquivado")
      .not("domain_renewal_date", "is", null),
    supabase
      .from("invoices")
      .select("number,client_name,amount,due_date,status")
      .not("due_date", "is", null)
      .neq("status", "paga"),
  ]);

  const events: Ev[] = [
    ...(products ?? []).map((p) => ({
      date: p.domain_renewal_date as string,
      title: `Renovar domínio · ${p.name}`,
      type: "dominio" as const,
      meta: p.domain ?? "",
    })),
    ...(invoices ?? []).map((i) => ({
      date: i.due_date as string,
      title: `Fatura ${i.number} · ${i.client_name}`,
      type: "fatura" as const,
      meta: new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(Number(i.amount || 0)),
    })),
  ].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

  const upcoming30 = events.filter((e) => daysTo(e.date) >= 0 && daysTo(e.date) <= 30).length;
  const overdue = events.filter((e) => daysTo(e.date) < 0).length;

  function urgency(d: string) {
    const n = daysTo(d);
    if (n < 0) return { label: "vencido", variant: "destructive" as const };
    if (n <= 7) return { label: `em ${n}d`, variant: "default" as const };
    return { label: fmt(d), variant: "outline" as const };
  }

  return (
    <div className="@container/main flex flex-col gap-4 md:gap-6">
      <div className="space-y-1">
        <h1 className="text-2xl tracking-tight">Agenda</h1>
        <p className="text-muted-foreground text-sm">Renovações de domínio e vencimentos de faturas dos seus SaaS</p>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <Card>
          <CardHeader>
            <CardDescription>Eventos</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="font-medium text-2xl tabular-nums">{events.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription>Próx. 30 dias</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="font-medium text-2xl tabular-nums">{upcoming30}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription>Vencidos</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="font-medium text-2xl text-destructive tabular-nums">{overdue}</div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CalendarClock className="size-5" /> Próximos eventos
          </CardTitle>
          <CardDescription>Ordenados por data</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-2">
          {events.map((e, i) => {
            const u = urgency(e.date);
            return (
              <div key={i} className="flex items-center gap-3 rounded-lg border p-3">
                <div
                  className={`flex size-9 items-center justify-center rounded-lg ${e.type === "dominio" ? "bg-emerald-500/10 text-emerald-600" : "bg-violet-500/10 text-violet-600"}`}
                >
                  {e.type === "dominio" ? <Globe className="size-4" /> : <ReceiptText className="size-4" />}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate font-medium">{e.title}</div>
                  <div className="text-muted-foreground text-xs">
                    {e.meta} · {fmt(e.date)}
                  </div>
                </div>
                <Badge variant={u.variant}>{u.label}</Badge>
              </div>
            );
          })}
          {events.length === 0 && (
            <p className="py-6 text-center text-muted-foreground text-sm">
              Sem eventos. Defina a “Renovação do domínio” em cada produto (/dashboard/products) e crie faturas com
              vencimento.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
