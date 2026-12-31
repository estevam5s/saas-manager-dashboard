"use client";

import * as React from "react";

import { Bell, Loader2, Search, Shield, Trash2, User } from "lucide-react";
import { toast } from "sonner";

import { Bloco, Faixas, Grade, Numero, Topo } from "@/components/bento";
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
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";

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

const ADMIN_PERMS = Object.fromEntries(PERMISSIONS.map((p) => [p.key, true]));

type Person = {
  id: string;
  name: string | null;
  email: string | null;
  role: string;
  permissions: Record<string, boolean> | null;
  plan?: string;
  status?: string;
};
type Plan = { slug: string; name: string };

export function UsersManager({
  initial,
  plans,
  currentUserId,
}: {
  initial: Person[];
  plans: Plan[];
  currentUserId?: string | null;
}) {
  const [people, setPeople] = React.useState<Person[]>(initial);
  const [q, setQ] = React.useState("");
  const [savingId, setSavingId] = React.useState<string | null>(null);
  const [deletingId, setDeletingId] = React.useState<string | null>(null);
  const [alertOpen, setAlertOpen] = React.useState(false);
  const [alertMsg, setAlertMsg] = React.useState("");

  async function call(body: any) {
    const res = await fetch("/api/roles", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      const { error } = await res.json().catch(() => ({ error: "Falha" }));
      throw new Error(error);
    }
    return res.json();
  }

  async function changeRole(p: Person, role: string) {
    const antes = people;
    setPeople((a) => a.map((x) => (x.id === p.id ? { ...x, role } : x)));
    setSavingId(p.id);
    try {
      await call({ userId: p.id, role });
      toast.success("Papel atualizado");
    } catch (e: any) {
      setPeople(antes);
      toast.error(e.message);
    } finally {
      setSavingId(null);
    }
  }
  async function changePlan(p: Person, plan: string) {
    const antes = people;
    setPeople((a) => a.map((x) => (x.id === p.id ? { ...x, plan } : x)));
    setSavingId(p.id);
    try {
      await call({ userId: p.id, plan });
      toast.success("Plano alterado");
    } catch (e: any) {
      setPeople(antes);
      toast.error(e.message);
    } finally {
      setSavingId(null);
    }
  }
  async function togglePerm(p: Person, key: string, value: boolean) {
    const next = { ...(p.permissions ?? {}), [key]: value };
    const antes = people;
    setPeople((a) => a.map((x) => (x.id === p.id ? { ...x, permissions: next } : x)));
    try {
      await call({ userId: p.id, permissions: next });
    } catch (e: any) {
      setPeople(antes);
      toast.error(e.message);
    }
  }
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
      toast.error("Erro ao remover", { description: error });
      return;
    }
    setPeople((a) => a.filter((x) => x.id !== p.id));
    toast.success("Usuário removido", { description: "Conta apagada, e-mail liberado." });
  }
  async function sendAlert() {
    if (!alertMsg.trim()) return;
    try {
      await call({ userId: "broadcast", alert: alertMsg });
      toast.success("Aviso registrado");
      setAlertOpen(false);
      setAlertMsg("");
    } catch (e: any) {
      toast.error(e.message);
    }
  }

  const effectivePerms = (p: Person) => (p.role === "admin" ? ADMIN_PERMS : (p.permissions ?? {}));
  const filtered = people.filter(
    (p) =>
      !q ||
      (p.name ?? "").toLowerCase().includes(q.toLowerCase()) ||
      (p.email ?? "").toLowerCase().includes(q.toLowerCase()),
  );
  const admins = people.filter((p) => p.role === "admin").length;
  const paying = people.filter((p) => p.plan && p.plan !== "gratuito" && p.plan !== "free").length;
  const planName = (slug?: string) => plans.find((p) => p.slug === slug)?.name ?? slug ?? "Gratuito";

  return (
    <div className="@container/main flex flex-col gap-3">
      <Topo titulo="Usuários" texto="Quem tem conta no Saastra, com o papel, o plano e o que cada um pode fazer.">
        <Button variant="outline" onClick={() => setAlertOpen(true)}>
          <Bell className="size-4" /> Registrar aviso
        </Button>
      </Topo>
      <Grade>
        <Numero tom="cor" rotulo="Contas" valor={people.length} nota={`${people.length - admins} clientes`} />
        <Numero rotulo="Administradores" valor={admins} nota="Veem e mudam tudo" />
        <Numero rotulo="Em plano pago" valor={paying} nota="Inclui quem está em teste" />
        <Bloco titulo="Planos">
          <Faixas
            dados={[
              ...people.reduce(
                (m, p) => m.set(planName(p.plan), (m.get(planName(p.plan)) ?? 0) + 1),
                new Map<string, number>(),
              ),
            ]
              .sort((a, b) => b[1] - a[1])
              .map(([nome, valor]) => ({ nome, valor }))}
            cor="var(--bt-cor2)"
            limite={4}
          />
        </Bloco>
      </Grade>
      <Bloco
        titulo="Todas as contas"
        nota={`${filtered.length} de ${people.length}`}
        acao={
          <div className="relative w-full sm:w-64">
            <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Nome ou e-mail"
              aria-label="Buscar usuário"
              className="pl-9"
            />
          </div>
        }
      >
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Usuário</TableHead>
                <TableHead className="w-40">Papel</TableHead>
                <TableHead className="w-44">Plano</TableHead>
                <TableHead>Permissões</TableHead>
                <TableHead className="w-10" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5} className="text-muted-foreground py-8 text-center">
                    Nenhum usuário.
                  </TableCell>
                </TableRow>
              )}
              {filtered.map((p) => {
                const perms = effectivePerms(p);
                const granted = PERMISSIONS.filter((x) => perms[x.key]).length;
                const isAdmin = p.role === "admin";
                return (
                  <TableRow key={p.id}>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        {isAdmin ? (
                          <Shield className="text-primary size-4" />
                        ) : (
                          <User className="text-muted-foreground size-4" />
                        )}
                        <div>
                          <div className="font-medium">{p.name || "Sem nome"}</div>
                          <div className="text-muted-foreground text-xs">{p.email}</div>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Select value={p.role} disabled={p.id === currentUserId} onValueChange={(v) => changeRole(p, v)}>
                        <SelectTrigger className="h-8">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="admin">Administrador</SelectItem>
                          <SelectItem value="customer">Cliente</SelectItem>
                        </SelectContent>
                      </Select>
                    </TableCell>
                    <TableCell>
                      <Select value={p.plan ?? "gratuito"} onValueChange={(v) => changePlan(p, v)}>
                        <SelectTrigger className="h-8">
                          <SelectValue placeholder="Plano" />
                        </SelectTrigger>
                        <SelectContent>
                          {plans.map((pl) => (
                            <SelectItem key={pl.slug} value={pl.slug}>
                              {pl.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </TableCell>
                    <TableCell>
                      <Popover>
                        <PopoverTrigger asChild>
                          <Button variant="outline" size="sm" disabled={isAdmin}>
                            <Badge variant="secondary" className="mr-1">
                              {isAdmin ? "Tudo" : granted}
                            </Badge>
                            {isAdmin ? "Acesso total" : "Permissões"}
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-64" align="start">
                          <div className="flex flex-col gap-2">
                            <p className="text-sm font-medium">Permissões de {p.name || p.email}</p>
                            {PERMISSIONS.map((perm) => (
                              <label key={perm.key} className="flex cursor-pointer items-center gap-2 text-sm">
                                <Checkbox
                                  checked={!!perms[perm.key]}
                                  onCheckedChange={(c) => togglePerm(p, perm.key, c === true)}
                                />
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
                              title={p.id === currentUserId ? "Você não pode remover a si mesmo" : "Remover"}
                            >
                              {deletingId === p.id ? (
                                <Loader2 className="size-4 animate-spin" />
                              ) : (
                                <Trash2 className="size-4" />
                              )}
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Remover usuário?</AlertDialogTitle>
                              <AlertDialogDescription>
                                A conta de <strong>{p.name || p.email}</strong> será apagada permanentemente. O e-mail
                                ficará livre. Ação irreversível.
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
        </div>
      </Bloco>

      <Dialog open={alertOpen} onOpenChange={setAlertOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Registrar aviso</DialogTitle>
            <DialogDescription>Fica guardado em Registro, com o seu nome e a data. Não envia e-mail.</DialogDescription>
          </DialogHeader>
          <Textarea
            rows={4}
            placeholder="Ex.: Manutenção programada no dia 25/06 às 22h."
            value={alertMsg}
            onChange={(e) => setAlertMsg(e.target.value)}
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setAlertOpen(false)}>
              Cancelar
            </Button>
            <Button onClick={sendAlert}>
              <Bell className="size-4" /> Registrar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
