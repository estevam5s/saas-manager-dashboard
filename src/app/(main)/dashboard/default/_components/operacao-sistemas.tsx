import Link from "next/link";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { diasSSL, haQuanto, porcento } from "@/lib/vitrine";
import { lerVitrine } from "@/lib/vitrine-server";

const cor = (up: number) => (up >= 99.5 ? "bg-emerald-600" : up >= 95 ? "bg-amber-500" : "bg-red-600");

/** O que o monitor do Portal mediu em cada sistema. */
export async function OperacaoSistemas() {
  const { sistemas } = await lerVitrine();
  const agora = Date.now();
  const lista = [...sistemas].sort(
    (a, b) => (a.estado.up30 ?? 101) - (b.estado.up30 ?? 101) || a.nome.localeCompare(b.nome),
  );
  return (
    <Card>
      <CardHeader>
        <CardTitle>Operação dos sistemas</CardTitle>
        <CardDescription>
          Medido pelo monitor do Portal nos últimos 30 dias. Os menos estáveis vêm primeiro.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Sistema</TableHead>
              <TableHead>Dia a dia</TableHead>
              <TableHead className="text-right">24 h</TableHead>
              <TableHead className="text-right">30 dias</TableHead>
              <TableHead className="text-right">Resposta</TableHead>
              <TableHead className="text-right">Certificado</TableHead>
              <TableHead className="text-right">Nota</TableHead>
              <TableHead className="text-right">Verificado</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {lista.map((s) => {
              const ssl = diasSSL(s, agora);
              return (
                <TableRow key={s.slug}>
                  <TableCell className="font-medium">
                    <span
                      className={cn(
                        "mr-2 inline-block size-2 rounded-full",
                        s.estado.online ? "bg-emerald-600" : "bg-red-600",
                      )}
                      title={s.estado.online ? "No ar" : "Fora do ar"}
                    />
                    <Link href={`/dashboard/products/${s.slug}`} className="hover:underline">
                      {s.nome}
                    </Link>
                  </TableCell>
                  <TableCell>
                    <span className="flex h-5 gap-0.5">
                      {s.estado.dias.map(([d, up]) => (
                        <i key={d} title={`${d}: ${porcento(up)}`} className={cn("w-1.5 rounded-sm", cor(up))} />
                      ))}
                    </span>
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{porcento(s.estado.up24)}</TableCell>
                  <TableCell className="text-right tabular-nums">{porcento(s.estado.up30, 2)}</TableCell>
                  <TableCell className="text-right tabular-nums">
                    {s.estado.ms == null ? "sem dado" : `${s.estado.ms} ms`}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{ssl == null ? "sem dado" : `${ssl} dias`}</TableCell>
                  <TableCell className="text-right tabular-nums">{s.estado.nota ?? "sem dado"}</TableCell>
                  <TableCell className="text-right text-muted-foreground">{haQuanto(s.estado.em, agora)}</TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
