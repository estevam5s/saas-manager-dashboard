"use client";

import * as React from "react";

import { Loader2, Search, Shield, Trash2, User } from "lucide-react";
import { toast } from "sonner";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export const PERMISSIONS = [
  { key: "products", label: "Gerenciar produtos SaaS" },
  { key: "analytics", label: "Métricas globais" },
  { key: "finance", label: "Financeiro e faturas" },
  { key: "crm", label: "CRM e clientes" },
  { key: "incidents", label: "Incidentes" },
  { key: "campaigns", label: "Campanhas (e-mail)" },
  { key: "support", label: "Atendimento (chat)" },
  { key: "settings", label: "Configurações" },
] as const;

// Permissões implícitas por papel (admin tem tudo).
const ADMIN_PERMS = Object.fromEntries(PERMISSIONS.map((p) => [p.key, true]));

type Person = {
  id: string;
  name: string | null;
  email: string | null;
  role: string;
  permissions: Record<string, boolean> | null;
};

export function RolesManager({ initial, currentUserId }: { initial: Person[]; currentUserId?: string | null }) {
  const [people, setPeople] = React.useState<Person[]>(initial);
  const [q, setQ] = React.useState("");
  const [savingId, setSavingId] = React.useState<string | null>(null);
  const [deletingId, setDeletingId] = React.useState<string | null>(null);

  async function removeUser(p: Person) {
    setDeletingId(p.id);
    const res = await fetch("/api/roles", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId: p.id }),
    });
    setDeletingId(null);
    if (!res.ok) {
      const { error } = await res.json().catch(() => ({ error: "Falha" }));
      toast.error("Erro ao remover usuário", { description: error });
      return;
    }
    setPeople((arr) => arr.filter((x) => x.id !== p.id));
    toast.success("Usuário removido", { description: "A conta foi apagada e o e-mail liberado." });
  }

  async function save(userId: string, patch: { role?: string; permissions?: Record<string, boolean> }) {
    setSavingId(userId);
    const res = await fetch("/api/roles", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId, ...patch }),
    });
    setSavingId(null);
    if (!res.ok) {
      const { error } = await res.json().catch(() => ({ error: "Falha" }));
      toast.error("Erro ao salvar", { description: error });
      return false;
    }
    toast.success("Permissões atualizadas");
    return true;
  }

  async function changeRole(p: Person, role: string) {
    setPeople((arr) => arr.map((x) => (x.id === p.id ? { ...x, role } : x)));
    await save(p.id, { role });
  }

  async function togglePerm(p: Person, key: string, value: boolean) {
    const next = { ...(p.permissions ?? {}), [key]: value };
    setPeople((arr) => arr.map((x) => (x.id === p.id ? { ...x, permissions: next } : x)));
    await save(p.id, { permissions: next });
  }

  function effectivePerms(p: Person): Record<string, boolean> {
    return p.role === "admin" ? ADMIN_PERMS : p.permissions ?? {};
  }

  const filtered = people.filter(
    (p) => !q || (p.name ?? "").toLowerCase().includes(q.toLowerCase()) || (p.email ?? "").toLowerCase().includes(q.toLowerCase()),
  );
  const admins = people.filter((p) => p.role === "admin").length;

  return (
    <div className="@container/main flex flex-col gap-4 md:gap-6">
      <div className="space-y-1">
        <h1 className="text-2xl tracking-tight">Papéis e permissões</h1>
        <p className="text-muted-foreground text-sm">
          Atribua papéis e permissões granulares a cada usuário — reforçado por RLS no banco
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Card><CardHeader className="pb-2"><CardDescription>Usuários</CardDescription><CardTitle className="text-2xl">{people.length}</CardTitle></CardHeader></Card>
        <Card><CardHeader className="pb-2"><CardDescription>Administradores</CardDescription><CardTitle className="text-2xl">{admins}</CardTitle></CardHeader></Card>
        <Card><CardHeader className="pb-2"><CardDescription>Clientes</CardDescription><CardTitle className="text-2xl">{people.length - admins}</CardTitle></CardHeader></Card>
        <Card><CardHeader className="pb-2"><CardDescription>Permissões</CardDescription><CardTitle className="text-2xl">{PERMISSIONS.length}</CardTitle></CardHeader></Card>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle>Usuários da plataforma</CardTitle>
              <CardDescription>Mude o papel e ajuste o que cada um pode acessar</CardDescription>
            </div>
            <div className="relative sm:w-64">
              <Search className="text-muted-foreground absolute top-2.5 left-2.5 size-4" />
              <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar por nome ou e-mail…" className="pl-8" />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Usuário</TableHead>
                <TableHead className="w-44">Papel</TableHead>
                <TableHead>Permissões</TableHead>
                <TableHead className="w-10" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.length === 0 && (
                <TableRow><TableCell colSpan={4} className="text-muted-foreground py-8 text-center">Nenhum usuário encontrado.</TableCell></TableRow>
              )}
              {filtered.map((p) => {
                const perms = effectivePerms(p);
                const granted = PERMISSIONS.filter((perm) => perms[perm.key]).length;
                const isAdmin = p.role === "admin";
                return (
                  <TableRow key={p.id}>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        {isAdmin ? <Shield className="text-primary size-4" /> : <User className="text-muted-foreground size-4" />}
                        <div>
                          <div className="font-medium">{p.name || "—"}</div>
                          <div className="text-muted-foreground text-xs">{p.email}</div>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Select value={p.role} onValueChange={(v) => changeRole(p, v)}>
                        <SelectTrigger className="h-8"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="admin">Administrador</SelectItem>
                          <SelectItem value="customer">Cliente</SelectItem>
                        </SelectContent>
                      </Select>
                    </TableCell>
                    <TableCell>
                      <Popover>
                        <PopoverTrigger asChild>
                          <Button variant="outline" size="sm" disabled={isAdmin}>
                            <Badge variant="secondary" className="mr-1">{isAdmin ? "Tudo" : granted}</Badge>
                            {isAdmin ? "Acesso total" : "Editar permissões"}
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-64" align="start">
                          <div className="flex flex-col gap-2">
                            <p className="text-sm font-medium">Permissões de {p.name || p.email}</p>
                            {PERMISSIONS.map((perm) => (
                              <label key={perm.key} className="flex cursor-pointer items-center gap-2 text-sm">
                                <Checkbox checked={!!perms[perm.key]} onCheckedChange={(c) => togglePerm(p, perm.key, c === true)} />
                                {perm.label}
                              </label>
                            ))}
                          </div>
                        </PopoverContent>
                      </Popover>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center justify-end gap-1">
                        {savingId === p.id && <Loader2 className="text-muted-foreground size-4 animate-spin" />}
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="text-muted-foreground hover:text-destructive size-8"
                              disabled={p.id === currentUserId || deletingId === p.id}
                              title={p.id === currentUserId ? "Você não pode remover a si mesmo" : "Remover usuário"}
                            >
                              {deletingId === p.id ? <Loader2 className="size-4 animate-spin" /> : <Trash2 className="size-4" />}
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Remover usuário?</AlertDialogTitle>
                              <AlertDialogDescription>
                                A conta de <strong>{p.name || p.email}</strong> será apagada permanentemente, junto com seus dados.
                                O e-mail ficará livre para um novo cadastro. Esta ação não pode ser desfeita.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancelar</AlertDialogCancel>
                              <AlertDialogAction
                                onClick={() => removeUser(p)}
                                className="bg-destructive text-white hover:bg-destructive/90"
                              >
                                Remover
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Referência de permissões</CardTitle>
          <CardDescription>O que cada permissão libera na plataforma</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-2 sm:grid-cols-2">
          {PERMISSIONS.map((perm) => (
            <div key={perm.key} className="flex items-center gap-2 rounded-md border p-2 text-sm">
              <Badge variant="outline" className="font-mono text-[10px]">{perm.key}</Badge>
              {perm.label}
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
