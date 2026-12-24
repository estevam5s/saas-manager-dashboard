import { Check, Shield, User, X } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { createClient } from "@/lib/supabase/server";

const ROLES = [
  {
    key: "admin",
    name: "Administrador",
    icon: Shield,
    description: "Acesso total ao ecossistema e a todos os SaaS.",
    perms: { "Gerenciar produtos SaaS": true, "Ver métricas globais": true, "Financeiro e faturas": true, "Incidentes": true, "Ver dados de todos": true, "Configurações": true },
  },
  {
    key: "customer",
    name: "Cliente",
    icon: User,
    description: "Acessa apenas os próprios dados, conforme o plano assinado.",
    perms: { "Gerenciar produtos SaaS": true, "Ver métricas globais": false, "Financeiro e faturas": false, "Incidentes": false, "Ver dados de todos": false, "Configurações": true },
  },
];

export async function SaasRoles() {
  const supabase = await createClient();
  const { data: profiles } = await supabase.from("profiles").select("role");
  const countBy = (r: string) => (profiles ?? []).filter((p) => p.role === r).length;
  const allPerms = Object.keys(ROLES[0].perms);

  return (
    <div className="flex flex-col gap-4 md:gap-6">
      <div className="space-y-1">
        <h1 className="text-2xl tracking-tight">Papéis e permissões</h1>
        <p className="text-muted-foreground text-sm">Controle de acesso baseado em papel (RBAC) — reforçado por RLS no banco</p>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {ROLES.map((r) => (
          <Card key={r.key}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <r.icon className="size-5" /> {r.name}
                <Badge variant="outline" className="ml-auto">
                  {countBy(r.key)} usuário(s)
                </Badge>
              </CardTitle>
              <CardDescription>{r.description}</CardDescription>
            </CardHeader>
            <CardContent />
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Matriz de permissões</CardTitle>
          <CardDescription>O que cada papel pode acessar</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Permissão</TableHead>
                {ROLES.map((r) => (
                  <TableHead key={r.key} className="text-center">{r.name}</TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {allPerms.map((perm) => (
                <TableRow key={perm}>
                  <TableCell className="font-medium">{perm}</TableCell>
                  {ROLES.map((r) => (
                    <TableCell key={r.key} className="text-center">
                      {(r.perms as any)[perm] ? (
                        <Check className="text-primary mx-auto size-4" />
                      ) : (
                        <X className="text-muted-foreground mx-auto size-4" />
                      )}
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
