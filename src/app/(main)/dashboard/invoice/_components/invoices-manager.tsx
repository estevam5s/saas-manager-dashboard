"use client";

import { useState } from "react";

import { useRouter } from "next/navigation";

import { Check, Loader2, Pencil, Plus, Printer, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Abas, Bloco, Grade, Numero, Selo, type TomSelo, Topo, Vazio } from "@/components/bento";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import { brl, dataBR, diaSP } from "@/lib/formatos";
import { createClient } from "@/lib/supabase/client";

type Invoice = Record<string, any>;
const fmtDate = (d?: string | null) => (d ? dataBR(d) : "sem data");
const EMPTY: Invoice = {
  client_name: "",
  client_email: "",
  description: "",
  amount: 0,
  status: "rascunho",
  due_date: "",
};
const TOM: Record<string, TomSelo> = { paga: "bom", enviada: "lilas", rascunho: "neutro", cancelada: "ruim" };

export function InvoicesManager({ invoices }: { invoices: Invoice[] }) {
  const router = useRouter();
  const supabase = createClient();
  const [selected, setSelected] = useState<Invoice | null>(invoices[0] ?? null);
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<Invoice>(EMPTY);
  const isEdit = Boolean(form.id);
  const set = (k: string, v: any) => setForm((f) => ({ ...f, [k]: v }));

  const total = invoices.filter((i) => i.status !== "cancelada").reduce((s, i) => s + Number(i.amount || 0), 0);
  const paid = invoices.filter((i) => i.status === "paga").reduce((s, i) => s + Number(i.amount || 0), 0);

  function openNew() {
    setForm(EMPTY);
    setOpen(true);
  }
  function openEdit(i: Invoice) {
    setForm({ ...EMPTY, ...i, due_date: i.due_date ?? "" });
    setOpen(true);
  }

  async function save() {
    if (!form.client_name) {
      toast.error("Informe o cliente.");
      return;
    }
    setSaving(true);
    try {
      const payload: Invoice = {
        client_name: form.client_name,
        client_email: form.client_email || null,
        description: form.description || null,
        amount: Number(form.amount) || 0,
        status: form.status,
        due_date: form.due_date || null,
      };
      const { error } = isEdit
        ? await supabase.from("invoices").update(payload).eq("id", form.id)
        : await supabase.from("invoices").insert(payload);
      if (error) {
        toast.error("Erro ao salvar", { description: error.message });
        return;
      }
      toast.success(isEdit ? "Fatura atualizada." : "Fatura criada.");
      if (isEdit && selected?.id === form.id) setSelected({ ...selected, ...payload });
      setOpen(false);
      router.refresh();
    } finally {
      setSaving(false);
    }
  }
  async function setStatus(i: Invoice, status: string) {
    const { error } = await supabase.from("invoices").update({ status }).eq("id", i.id);
    if (error) {
      toast.error("A fatura não mudou", { description: error.message });
      return;
    }
    setSelected({ ...i, status });
    toast.success(`Fatura marcada como ${status}.`);
    router.refresh();
  }
  async function remove(i: Invoice) {
    if (!confirm(`Remover a fatura ${i.number}?`)) return;
    const { error } = await supabase.from("invoices").delete().eq("id", i.id);
    if (error) {
      toast.error("A fatura não foi removida", { description: error.message });
      return;
    }
    if (selected?.id === i.id) setSelected(null);
    toast.success("Fatura removida.");
    router.refresh();
  }

  const hoje = diaSP();
  const aberta = (i: Invoice) => i.status === "enviada" || i.status === "rascunho";
  const vencida = (i: Invoice) => i.status === "enviada" && !!i.due_date && i.due_date < hoje;
  const somar = (l: Invoice[]) => l.reduce((t, i) => t + Number(i.amount || 0), 0);
  const [filtro, setFiltro] = useState<"todas" | "abertas" | "vencidas" | "pagas">("todas");
  const vistas = invoices.filter(
    (i) =>
      filtro === "todas" ||
      (filtro === "abertas" ? aberta(i) : filtro === "vencidas" ? vencida(i) : i.status === "paga"),
  );
  const vencidas = invoices.filter(vencida);

  return (
    <div className="flex flex-col gap-3">
      <Topo titulo="Faturas" texto="Cobranças avulsas feitas por você. As assinaturas da Stripe ficam no Financeiro.">
        <Button onClick={openNew}>
          <Plus className="size-4" /> Nova fatura
        </Button>
      </Topo>
      <Grade>
        <Numero
          tom="cor"
          rotulo="Recebido"
          valor={paid}
          formato="brl"
          nota={`${invoices.filter((i) => i.status === "paga").length} quitadas`}
        />
        <Numero
          rotulo="A receber"
          valor={somar(invoices.filter((i) => i.status === "enviada"))}
          formato="brl"
          nota="Enviadas e ainda não pagas"
        />
        <Numero
          tom={vencidas.length ? "escuro" : "claro"}
          rotulo="Vencido"
          valor={somar(vencidas)}
          formato="brl"
          nota={vencidas.length ? `${vencidas.length} para cobrar` : "Nada vencido"}
        />
        <Numero rotulo="Total faturado" valor={total} formato="brl" nota="Sem contar as canceladas" />
      </Grade>

      <div className="grid grid-cols-1 items-start gap-3 lg:grid-cols-[1fr_1.1fr]">
        <Bloco
          titulo="Lista"
          acao={
            <Abas
              rotulo="Filtrar faturas"
              valor={filtro}
              aoMudar={setFiltro}
              opcoes={[
                ["todas", "Todas", invoices.length],
                ["abertas", "Abertas", invoices.filter(aberta).length],
                ["vencidas", "Vencidas", vencidas.length],
                ["pagas", "Pagas", invoices.filter((i) => i.status === "paga").length],
              ]}
            />
          }
        >
          {vistas.length ? (
            <ul className="-mx-2">
              {vistas.map((i) => (
                <li key={i.id}>
                  <button
                    type="button"
                    onClick={() => setSelected(i)}
                    aria-current={selected?.id === i.id || undefined}
                    className="flex min-h-14 w-full items-center gap-3 rounded-2xl px-3 py-2 text-left outline-hidden transition-colors hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring aria-[current]:bg-muted"
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium text-sm">{i.client_name}</span>
                      <span className="block truncate text-[13px] text-muted-foreground">
                        {[i.number, i.due_date && `vence ${fmtDate(i.due_date)}`].filter(Boolean).join(", ")}
                      </span>
                    </span>
                    <Selo tom={vencida(i) ? "ruim" : TOM[i.status]}>{vencida(i) ? "vencida" : i.status}</Selo>
                    <span className="font-mono text-sm tabular-nums">{brl(Number(i.amount || 0))}</span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <Vazio>
              {invoices.length ? "Nenhuma fatura com esse filtro." : "Nenhuma fatura ainda. Comece por Nova fatura."}
            </Vazio>
          )}
        </Bloco>

        {/* Preview da fatura */}
        {selected ? (
          <Card>
            <CardContent className="p-0">
              <div id="invoice-paper" className="flex flex-col gap-6 bg-white p-8 text-slate-900">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2">
                    <span className="flex size-9 items-center justify-center rounded-lg bg-slate-900">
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
                    <span className="text-slate-500 text-xs">{selected.status}</span>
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
                    <div className="flex justify-between text-slate-500">
                      <span>Subtotal</span>
                      <span className="tabular-nums">{brl(Number(selected.amount || 0))}</span>
                    </div>
                    <div className="flex justify-between border-t pt-1 text-base font-semibold">
                      <span>Total</span>
                      <span className="tabular-nums">{brl(Number(selected.amount || 0))}</span>
                    </div>
                  </div>
                </div>

                <p className="text-center text-xs text-slate-400">Emitida pelo Saastra. Não vale como nota fiscal.</p>
              </div>
            </CardContent>
            <CardContent className="flex flex-wrap gap-2 border-t pt-4 print:hidden">
              <Button size="sm" variant="outline" onClick={() => window.print()}>
                <Printer className="size-4" /> Imprimir / PDF
              </Button>
              <Button size="sm" variant="outline" onClick={() => openEdit(selected)}>
                <Pencil className="size-4" /> Editar
              </Button>
              {selected.status !== "paga" && (
                <Button size="sm" onClick={() => setStatus(selected, "paga")}>
                  <Check className="size-4" /> Marcar paga
                </Button>
              )}
              <Button size="sm" variant="ghost" onClick={() => remove(selected)}>
                <Trash2 className="text-destructive size-4" />
              </Button>
            </CardContent>
          </Card>
        ) : (
          <Card className="flex items-center justify-center p-10 text-muted-foreground text-sm">
            Escolha uma fatura para ver, imprimir ou marcar como paga.
          </Card>
        )}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{isEdit ? `Editar ${form.number ?? "fatura"}` : "Nova fatura"}</DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Fd label="Cliente" full>
              <Input value={form.client_name} onChange={(e) => set("client_name", e.target.value)} />
            </Fd>
            <Fd label="E-mail do cliente" full>
              <Input
                type="email"
                value={form.client_email ?? ""}
                onChange={(e) => set("client_email", e.target.value)}
              />
            </Fd>
            <Fd label="Valor (R$)">
              <Input type="number" step="0.01" value={form.amount} onChange={(e) => set("amount", e.target.value)} />
            </Fd>
            <Fd label="Vencimento">
              <Input type="date" value={form.due_date ?? ""} onChange={(e) => set("due_date", e.target.value)} />
            </Fd>
            <Fd label="Status">
              <NativeSelect className="w-full" value={form.status} onChange={(e) => set("status", e.target.value)}>
                <option value="rascunho">Rascunho</option>
                <option value="enviada">Enviada</option>
                <option value="paga">Paga</option>
                <option value="cancelada">Cancelada</option>
              </NativeSelect>
            </Fd>
            <Fd label="Descrição" full>
              <Textarea rows={2} value={form.description ?? ""} onChange={(e) => set("description", e.target.value)} />
            </Fd>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)} disabled={saving}>
              Cancelar
            </Button>
            <Button onClick={save} disabled={saving}>
              {saving && <Loader2 className="size-4 animate-spin" />}
              {isEdit ? "Salvar" : "Criar fatura"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Fd({ label, children, full }: { label: string; children: React.ReactNode; full?: boolean }) {
  return (
    <div className={`flex flex-col gap-1.5 ${full ? "sm:col-span-2" : ""}`}>
      <Label className="text-xs">{label}</Label>
      {children}
    </div>
  );
}
