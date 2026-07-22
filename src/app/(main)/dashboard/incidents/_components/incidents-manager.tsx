"use client";

import { useState } from "react";

import { useRouter } from "next/navigation";
import { Loader2, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { createClient } from "@/lib/supabase/client";

type Incident = Record<string, any>;
const sev: Record<string, "default" | "secondary" | "outline" | "destructive"> = {
  baixa: "outline", media: "secondary", alta: "default", critica: "destructive",
};
const EMPTY: Incident = { title: "", severity: "media", status: "aberto", affected: "", description: "" };

export function IncidentsManager({ incidents }: { incidents: Incident[] }) {
  const router = useRouter();
  const supabase = createClient();
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<Incident>(EMPTY);
  const set = (k: string, v: any) => setForm((f) => ({ ...f, [k]: v }));

  const abertos = incidents.filter((i) => i.status !== "resolvido").length;

  async function create() {
    if (!form.title) { toast.error("Informe um título."); return; }
    setSaving(true);
    try {
      const { error } = await supabase.from("incidents").insert({
        title: form.title, severity: form.severity, status: form.status,
        affected: form.affected || null, description: form.description || null,
      });
      if (error) { toast.error("Erro", { description: error.message }); return; }
      toast.success("Incidente registrado."); setOpen(false); setForm(EMPTY); router.refresh();
    } finally { setSaving(false); }
  }
  async function setStatus(i: Incident, status: string) {
    await supabase.from("incidents").update({ status, resolved_at: status === "resolvido" ? new Date().toISOString() : null }).eq("id", i.id);
    router.refresh();
  }
  async function remove(i: Incident) {
    if (!confirm("Remover incidente?")) return;
    await supabase.from("incidents").delete().eq("id", i.id); router.refresh();
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl tracking-tight">Incidentes</h1>
          <p className="text-muted-foreground text-sm">{abertos} em aberto · {incidents.length} no total</p>
        </div>
        <Button onClick={() => { setForm(EMPTY); setOpen(true); }}><Plus className="size-4" /> Registrar incidente</Button>
      </div>

      <div className="rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Incidente</TableHead><TableHead>Severidade</TableHead><TableHead>Afetado</TableHead>
              <TableHead>Status</TableHead><TableHead>Quando</TableHead><TableHead className="text-right">Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {incidents.map((i) => (
              <TableRow key={i.id}>
                <TableCell>
                  <div className="font-medium">{i.title}</div>
                  {i.description && <div className="text-muted-foreground max-w-md truncate text-xs">{i.description}</div>}
                </TableCell>
                <TableCell><Badge variant={sev[i.severity] ?? "outline"}>{i.severity}</Badge></TableCell>
                <TableCell className="text-muted-foreground">{i.affected ?? "—"}</TableCell>
                <TableCell>
                  <NativeSelect className="w-full" value={i.status} onChange={(e) => setStatus(i, e.target.value)}>
                    <option value="aberto">aberto</option><option value="investigando">investigando</option><option value="resolvido">resolvido</option>
                  </NativeSelect>
                </TableCell>
                <TableCell className="text-muted-foreground">{new Date(i.created_at).toLocaleString("pt-BR")}</TableCell>
                <TableCell className="text-right"><Button size="icon" variant="ghost" onClick={() => remove(i)}><Trash2 className="text-destructive size-4" /></Button></TableCell>
              </TableRow>
            ))}
            {incidents.length === 0 && (
              <TableRow><TableCell colSpan={6} className="text-muted-foreground text-center">Nenhum incidente registrado. 🎉</TableCell></TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader><DialogTitle>Registrar incidente</DialogTitle></DialogHeader>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Fd label="Título" full><Input value={form.title} onChange={(e) => set("title", e.target.value)} /></Fd>
            <Fd label="Severidade"><NativeSelect className="w-full" value={form.severity} onChange={(e) => set("severity", e.target.value)}>
              <option value="baixa">Baixa</option><option value="media">Média</option><option value="alta">Alta</option><option value="critica">Crítica</option>
            </NativeSelect></Fd>
            <Fd label="Sistema afetado"><Input value={form.affected ?? ""} onChange={(e) => set("affected", e.target.value)} placeholder="painel / produto / API" /></Fd>
            <Fd label="Descrição" full><Textarea rows={3} value={form.description ?? ""} onChange={(e) => set("description", e.target.value)} /></Fd>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)} disabled={saving}>Cancelar</Button>
            <Button onClick={create} disabled={saving}>{saving && <Loader2 className="size-4 animate-spin" />}Registrar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Fd({ label, children, full }: { label: string; children: React.ReactNode; full?: boolean }) {
  return <div className={`flex flex-col gap-1.5 ${full ? "sm:col-span-2" : ""}`}><Label className="text-xs">{label}</Label>{children}</div>;
}
