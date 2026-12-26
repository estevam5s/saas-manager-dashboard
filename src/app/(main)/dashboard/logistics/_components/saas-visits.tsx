import { Globe, Monitor, Smartphone, Users } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { createClient } from "@/lib/supabase/server";

const num = (v: number) => new Intl.NumberFormat("pt-BR").format(v || 0);
const FLAG = (cc?: string) =>
  cc && cc.length === 2
    ? String.fromCodePoint(...[...cc.toUpperCase()].map((c) => 0x1f1e6 + c.charCodeAt(0) - 65))
    : "🌐";

export async function SaasVisits() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("visits")
    .select("product_slug,country,city,device,created_at")
    .order("created_at", { ascending: false })
    .limit(5000);

  const visits = data ?? [];
  const total = visits.length;
  const tally = (key: keyof (typeof visits)[number]) => {
    const m = new Map<string, number>();
    for (const v of visits) {
      const k = (v[key] as string) || "—";
      m.set(k, (m.get(k) ?? 0) + 1);
    }
    return [...m.entries()].sort((a, b) => b[1] - a[1]);
  };
  const byCountry = tally("country");
  const bySaas = tally("product_slug");
  const byDevice = Object.fromEntries(tally("device"));
  const last7 = visits.filter((v) => Date.now() - new Date(v.created_at).getTime() < 7 * 864e5).length;

  const kpis = [
    { icon: Users, label: "Visitas (total)", value: num(total) },
    { icon: Globe, label: "Países", value: num(byCountry.filter(([c]) => c !== "—").length) },
    { icon: Monitor, label: "Últimos 7 dias", value: num(last7) },
    { icon: Smartphone, label: "Mobile", value: num(byDevice["mobile"] ?? 0) },
  ];

  return (
    <div className="@container/main flex flex-col gap-4 md:gap-6">
      <div className="space-y-1">
        <h1 className="text-2xl tracking-tight">Visitas dos SaaS</h1>
        <p className="text-muted-foreground text-sm">
          Total de acessos em todos os seus produtos · país, cidade e dispositivo
        </p>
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
            <CardContent>
              <div className="text-2xl font-medium tabular-nums tracking-tight">{k.value}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      {total === 0 ? (
        <Card>
          <CardHeader>
            <CardTitle>Ative o rastreamento</CardTitle>
            <CardDescription>
              Cole este script em cada SaaS para começar a contar visitas (país/cidade automáticos)
            </CardDescription>
          </CardHeader>
          <CardContent>
            <pre className="bg-muted overflow-x-auto rounded-lg p-4 text-xs">
              {`<script src="https://manager.sysresearch.com.br/track.js" data-saas="gestaoze"></script>`}
            </pre>
            <p className="text-muted-foreground mt-2 text-xs">
              Troque <code>data-saas</code> pelo slug de cada produto (gestaoze, pytrack, zentrya, …).
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Por país</CardTitle>
              <CardDescription>De onde vêm os acessos</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              {byCountry.slice(0, 8).map(([c, n]) => (
                <div key={c} className="flex flex-col gap-1">
                  <div className="flex items-center justify-between text-sm">
                    <span>
                      {FLAG(c)} {c}
                    </span>
                    <span className="text-muted-foreground tabular-nums">{num(n)}</span>
                  </div>
                  <div className="bg-muted h-2 w-full overflow-hidden rounded-full">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-600"
                      style={{ width: `${(n / total) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Por SaaS</CardTitle>
              <CardDescription>Acessos por produto</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Produto</TableHead>
                    <TableHead className="text-right">Visitas</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {bySaas.map(([s, n]) => (
                    <TableRow key={s}>
                      <TableCell className="font-medium">{s}</TableCell>
                      <TableCell className="text-right tabular-nums">{num(n)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
