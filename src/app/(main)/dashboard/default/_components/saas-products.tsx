import { ArrowUpRight } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { HoverCard, HoverCardContent, HoverCardTrigger } from "@/components/ui/hover-card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { createClient } from "@/lib/supabase/server";

const brl = (v: number) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(v || 0);

const statusVariant: Record<string, "default" | "secondary" | "outline"> = {
  ativo: "default",
  beta: "secondary",
  desenvolvimento: "outline",
  pausado: "outline",
};

function siteUrl(p: any): string | null {
  return p.vercel_url || (p.domain ? `https://${p.domain}` : null);
}
function host(url: string | null): string | null {
  if (!url) return null;
  try {
    return new URL(url).hostname;
  } catch {
    return null;
  }
}

export async function SaasProducts() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("saas_products")
    .select("slug,name,category,status,domain,vercel_url,clients,monthly_revenue,monthly_price,image_url,social")
    .neq("status", "arquivado")
    .order("sort_order", { ascending: true });

  const products = data ?? [];

  return (
    <Card>
      <CardHeader>
        <CardTitle>Plataformas SaaS</CardTitle>
        <CardDescription>Clientes e receita por produto · passe o mouse para pré-visualizar o site</CardDescription>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Produto</TableHead>
              <TableHead>Categoria</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Clientes</TableHead>
              <TableHead className="text-right">MRR</TableHead>
              <TableHead>Link</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {products.map((p) => {
              const url = siteUrl(p);
              const h = host(url);
              const favicon = h ? `https://icons.duckduckgo.com/ip3/${h}.ico` : null;
              const shot = p.social?.shot_url ?? null;
              return (
                <TableRow key={p.slug}>
                  <TableCell className="font-medium">
                    <HoverCard openDelay={120}>
                      <HoverCardTrigger asChild>
                        <span className="inline-flex cursor-default items-center gap-2">
                          <span className="flex size-7 shrink-0 items-center justify-center overflow-hidden rounded-md bg-muted">
                            {p.image_url ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img src={p.image_url} alt="" className="size-7 object-cover" />
                            ) : favicon ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img src={favicon} alt="" className="size-4" />
                            ) : (
                              <span className="font-bold text-[10px]">{p.name.slice(0, 1)}</span>
                            )}
                          </span>
                          {p.name}
                        </span>
                      </HoverCardTrigger>
                      {url && (
                        <HoverCardContent className="w-[300px] p-2">
                          <div className="overflow-hidden rounded-md border">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={shot!}
                              alt={`Prévia de ${p.name}`}
                              className="h-[180px] w-full bg-muted object-cover"
                            />
                          </div>
                          <div className="mt-2 truncate text-muted-foreground text-xs">{h}</div>
                        </HoverCardContent>
                      )}
                    </HoverCard>
                  </TableCell>
                  <TableCell className="text-muted-foreground">{p.category ?? "—"}</TableCell>
                  <TableCell>
                    <Badge variant={statusVariant[p.status as string] ?? "outline"}>{p.status}</Badge>
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {new Intl.NumberFormat("pt-BR").format(p.clients || 0)}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{brl(Number(p.monthly_revenue || 0))}</TableCell>
                  <TableCell>
                    {url ? (
                      <a
                        href={url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-primary hover:underline"
                      >
                        abrir <ArrowUpRight className="size-3" />
                      </a>
                    ) : (
                      <span className="text-muted-foreground">—</span>
                    )}
                  </TableCell>
                </TableRow>
              );
            })}
            {products.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} className="text-center text-muted-foreground">
                  Nenhum produto cadastrado.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
