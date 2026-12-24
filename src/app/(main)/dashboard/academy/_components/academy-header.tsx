"use client";

import * as React from "react";

import Link from "next/link";
import { BookOpenCheck, Loader2, Megaphone, Plus } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

// Cabeçalho da Academia com ações funcionais (anúncio persiste; demais navegam).
export function AcademyHeader() {
  const [annOpen, setAnnOpen] = React.useState(false);
  const [assignOpen, setAssignOpen] = React.useState(false);
  const [msg, setMsg] = React.useState("");
  const [assign, setAssign] = React.useState({ title: "", due: "" });
  const [saving, setSaving] = React.useState(false);

  async function sendAnnouncement() {
    if (!msg.trim()) return;
    setSaving(true);
    try {
      const res = await fetch("/api/roles", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ userId: "broadcast", alert: `[Academia] ${msg}` }) });
      if (!res.ok) throw new Error();
      toast.success("Anúncio publicado para os alunos");
      setAnnOpen(false); setMsg("");
    } catch { toast.error("Falha ao publicar"); } finally { setSaving(false); }
  }

  function addAssignment() {
    if (!assign.title.trim()) return;
    try {
      const k = "academy_assignments";
      const cur = JSON.parse(localStorage.getItem(k) || "[]");
      localStorage.setItem(k, JSON.stringify([{ ...assign, id: Date.now() }, ...cur]));
    } catch {}
    toast.success("Atividade adicionada");
    setAssignOpen(false); setAssign({ title: "", due: "" });
  }

  return (
    <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
      <div className="space-y-1">
        <h1 className="text-3xl tracking-tight">Academia</h1>
        <p className="text-muted-foreground text-sm">Bom dia, professor(a). Veja um resumo da atividade de hoje.</p>
      </div>
      <div className="flex flex-wrap items-center gap-2 lg:w-fit">
        <Button size="sm" onClick={() => setAnnOpen(true)}><Megaphone /> Novo anúncio</Button>
        <Button size="sm" variant="outline" asChild><Link href="/dashboard/analytics"><BookOpenCheck /> Notas</Link></Button>
        <Button size="sm" variant="outline" onClick={() => setAssignOpen(true)}><Plus /> Adicionar atividade</Button>
      </div>

      <Dialog open={annOpen} onOpenChange={setAnnOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Novo anúncio</DialogTitle></DialogHeader>
          <Textarea rows={4} placeholder="Ex.: Aula extra de revisão na sexta às 18h." value={msg} onChange={(e) => setMsg(e.target.value)} />
          <DialogFooter>
            <Button variant="outline" onClick={() => setAnnOpen(false)}>Cancelar</Button>
            <Button onClick={sendAnnouncement} disabled={saving}>{saving && <Loader2 className="size-4 animate-spin" />} Publicar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={assignOpen} onOpenChange={setAssignOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Adicionar atividade</DialogTitle></DialogHeader>
          <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-1.5"><Label className="text-xs">Título</Label><Input value={assign.title} onChange={(e) => setAssign({ ...assign, title: e.target.value })} placeholder="Trabalho de matemática" /></div>
            <div className="flex flex-col gap-1.5"><Label className="text-xs">Entrega</Label><Input type="date" value={assign.due} onChange={(e) => setAssign({ ...assign, due: e.target.value })} /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAssignOpen(false)}>Cancelar</Button>
            <Button onClick={addAssignment}>Adicionar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
