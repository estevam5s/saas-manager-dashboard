"use client";

import { useState } from "react";

import { useRouter } from "next/navigation";
import { Check, Loader2, Pencil, Plus, Printer, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader } from "@/components/ui/card";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { createClient } from "@/lib/supabase/client";

type Invoice = Record<string, any>;
const brl = (v: number) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(v || 0);
const fmtDate = (d?: string) => (d ? new Date(d).toLocaleDateString("pt-BR") : "—");
const EMPTY: Invoice = { client_name: "", client_email: "", description: "", amount: 0, status: "rascunho", due_date: "" };
const statusVariant: Record<string, "default" | "secondary" | "outline" | "destructive"> = {
  paga: "default", enviada: "secondary", rascunho: "outline", cancelada: "destructive",
};

export function InvoicesManager({ invoices }: { invoices: Invoice[] }) {
  const router = useRouter();
  const supabase = createClient();
  const [selected, setSelected] = useState<Invoice | null>(invoices[0] ?? null);
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<Invoice>(EMPTY);
  const isEdit = Boolean(form.id);
  const set = (k: string, v: any) => setForm((f) => ({ ...f, [k]: v }));

  const total = invoices.reduce((s, i) => s + Number(i.amount || 0), 0);
  const paid = invoices.filter((i) => i.status === "paga").reduce((s, i) => s + Number(i.amount || 0), 0);

  function openNew() { setForm(EMPTY); setOpen(true); }
  function openEdit(i: Invoice) { setForm({ ...EMPTY, ...i, due_date: i.due_date ?? "" }); setOpen(true); }

  async function save() {
    if (!form.client_name) { toast.error("Informe o cliente."); return; }
    setSaving(true);
    try {
      const payload: Invoice = {
        client_name: form.client_name, client_email: form.client_email || null, description: form.description || null,
        amount: Number(form.amount) || 0, status: form.status, due_date: form.due_date || null,
      };
      const { error } = isEdit
        ? await supabase.from("invoices").update(payload).eq("id", form.id)
        : await supabase.from("invoices").insert(payload);
      if (error) { toast.error("Erro ao salvar", { description: error.message }); return; }
      toast.success(isEdit ? "Fatura atualizada." : "Fatura criada.");
      setOpen(false); router.refresh();
    } finally { setSaving(false); }
  }
  async function setStatus(i: Invoice, status: string) {
    await supabase.from("invoices").update({ status }).eq("id", i.id);
    setSelected({ ...i, status }); toast.success(`Fatura marcada como ${status}.`); router.refresh();
  }
  async function remove(i: Invoice) {
    if (!confirm(`Remover a fatura ${i.number}?`)) return;
    await supabase.from("invoices").delete().eq("id", i.id);
    if (selected?.id === i.id) setSelected(null);
    toast.success("Fatura removida."); router.refresh();
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Card><CardHeader><CardDescription>Total faturado</CardDescription></CardHeader><CardContent><div className="text-2xl font-medium tabular-nums">{brl(total)}</div></CardContent></Card>
        <Card><CardHeader><CardDescription>Recebido</CardDescription></CardHeader><CardContent><div className="text-2xl font-medium tabular-nums">{brl(paid)}</div></CardContent></Card>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_1.1fr]">
        {/* Lista */}
        <Card>
          <CardHeader className="flex-row items-center justify-between">
            <CardDescription>{invoices.length} fatura(s)</CardDescription>
            <Button size="sm" onClick={openNew}><Plus className="size-4" /> Nova</Button>
          </CardHeader>
          <CardContent className="px-0">
            <Table>
              <TableHeader>
                <TableRow><TableHead>Nº</TableHead><TableHead>Cliente</TableHead><TableHead className="text-right">Valor</TableHead><TableHead>Status</TableHead></TableRow>
              </TableHeader>
              <TableBody>
                {invoices.map((i) => (
                  <TableRow key={i.id} onClick={() => setSelected(i)} className={`cursor-pointer ${selected?.id === i.id ? "bg-muted/60" : ""}`}>
                    <TableCell className="font-mono text-xs">{i.number}</TableCell>
                    <TableCell className="font-medium">{i.client_name}</TableCell>
                    <TableCell className="text-right tabular-nums">{brl(Number(i.amount || 0))}</TableCell>
                    <TableCell><Badge variant={statusVariant[i.status] ?? "outline"}>{i.status}</Badge></TableCell>
                  </TableRow>
                ))}
                {invoices.length === 0 && (
                  <TableRow><TableCell colSpan={4} className="text-muted-foreground text-center">Nenhuma fatura.</TableCell></TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Preview da fatura */}
        {selected ? (
          <Card>
            <CardContent className="p-0">
              <div id="invoice-paper" className="flex flex-col gap-6 bg-white p-8 text-slate-900">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2">
                    <span className="flex size-9 items-center justify-center rounded-lg bg-gradient-to-br from-emerald-500 to-teal-700">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src="/logo.png" alt="" className="size-6" />
                    </span>
                    <div>
                      <div className="font-bold">Saastra</div>
                      <div className="text-xs text-slate-500">contato@estevamsouza.com.br</div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-mono text-sm font-semibold">{selected.number}</div>
                    <Badge variant={statusVariant[selected.status] ?? "outline"}>{selected.status}</Badge>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <div className="text-xs uppercase text-slate-400">Cobrar de</div>
                    <div className="font-medium">{selected.client_name}</div>
                    <div className="text-slate-500">{selected.client_email}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-xs uppercase text-slate-400">Vencimento</div>
                    <div className="font-medium">{fmtDate(selected.due_date)}</div>
                    <div className="text-xs uppercase text-slate-400 mt-2">Emissão</div>
                    <div>{fmtDate(selected.created_at)}</div>
                  </div>
                </div>

                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b text-left text-slate-400">
                      <th className="py-2 font-normal">Descrição</th>
                      <th className="py-2 text-right font-normal">Valor</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="border-b">
                      <td className="py-3">{selected.description || "Serviço / assinatura"}</td>
                      <td className="py-3 text-right tabular-nums">{brl(Number(selected.amount || 0))}</td>
                    </tr>
                  </tbody>
                </table>

                <div className="flex justify-end">
                  <div className="w-48 space-y-1 text-sm">
                    <div className="flex justify-between text-slate-500"><span>Subtotal</span><span className="tabular-nums">{brl(Number(selected.amount || 0))}</span></div>
                    <div className="flex justify-between border-t pt-1 text-base font-semibold"><span>Total</span><span className="tabular-nums">{brl(Number(selected.amount || 0))}</span></div>
                  </div>
                </div>

                <p className="text-center text-xs text-slate-400">Gerado pela Saastra · obrigado pela parceria.</p>
              </div>
            </CardContent>
            <CardHeader className="flex-row flex-wrap gap-2 border-t print:hidden">
              <Button size="sm" variant="outline" onClick={() => window.print()}><Printer className="size-4" /> Imprimir / PDF</Button>
              <Button size="sm" variant="outline" onClick={() => openEdit(selected)}><Pencil className="size-4" /> Editar</Button>
              {selected.status !== "paga" && (
                <Button size="sm" onClick={() => setStatus(selected, "paga")}><Check className="size-4" /> Marcar paga</Button>
              )}
              <Button size="sm" variant="ghost" onClick={() => remove(selected)}><Trash2 className="text-destructive size-4" /></Button>
            </CardHeader>
          </Card>
        ) : (
          <Card className="flex items-center justify-center p-10 text-muted-foreground text-sm">
            Selecione uma fatura para ver a pré-visualização.
          </Card>
        )}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader><DialogTitle>{isEdit ? `Editar ${form.number ?? "fatura"}` : "Nova fatura"}</DialogTitle></DialogHeader>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Fd label="Cliente" full><Input value={form.client_name} onChange={(e) => set("client_name", e.target.value)} /></Fd>
            <Fd label="E-mail do cliente" full><Input type="email" value={form.client_email ?? ""} onChange={(e) => set("client_email", e.target.value)} /></Fd>
            <Fd label="Valor (R$)"><Input type="number" step="0.01" value={form.amount} onChange={(e) => set("amount", e.target.value)} /></Fd>
            <Fd label="Vencimento"><Input type="date" value={form.due_date ?? ""} onChange={(e) => set("due_date", e.target.value)} /></Fd>
            <Fd label="Status"><NativeSelect className="w-full" value={form.status} onChange={(e) => set("status", e.target.value)}>
              <option value="rascunho">Rascunho</option><option value="enviada">Enviada</option><option value="paga">Paga</option><option value="cancelada">Cancelada</option>
            </NativeSelect></Fd>
            <Fd label="Descrição" full><Textarea rows={2} value={form.description ?? ""} onChange={(e) => set("description", e.target.value)} /></Fd>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)} disabled={saving}>Cancelar</Button>
            <Button onClick={save} disabled={saving}>{saving && <Loader2 className="size-4 animate-spin" />}{isEdit ? "Salvar" : "Criar fatura"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Fd({ label, children, full }: { label: string; children: React.ReactNode; full?: boolean }) {
  return <div className={`flex flex-col gap-1.5 ${full ? "sm:col-span-2" : ""}`}><Label className="text-xs">{label}</Label>{children}</div>;
}
