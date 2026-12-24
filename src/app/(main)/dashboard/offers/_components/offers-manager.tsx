"use client";

import { useState } from "react";

import { useRouter } from "next/navigation";
import { Loader2, Pencil, Plus, Trash2 } from "lucide-react";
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

type Offer = Record<string, any>;
const EMPTY: Offer = { product_id: "", title: "", description: "", discount_type: "percent", discount_value: 0, coupon_code: "", active: true, ends_at: "" };

export function OffersManager({ offers, products }: { offers: Offer[]; products: { id: string; name: string }[] }) {
  const router = useRouter();
  const supabase = createClient();
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<Offer>(EMPTY);
  const isEdit = Boolean(form.id);
  const set = (k: string, v: any) => setForm((f) => ({ ...f, [k]: v }));
  const productName = (id: string) => products.find((p) => p.id === id)?.name ?? "—";

  function openNew() { setForm({ ...EMPTY, product_id: products[0]?.id ?? "" }); setOpen(true); }
  function openEdit(o: Offer) { setForm({ ...EMPTY, ...o, ends_at: o.ends_at ? o.ends_at.slice(0, 10) : "" }); setOpen(true); }

  async function save() {
    if (!form.title) { toast.error("Informe um título."); return; }
    setSaving(true);
    try {
      const payload: Offer = {
        product_id: form.product_id || null,
        title: form.title,
        description: form.description || null,
        discount_type: form.discount_type,
        discount_value: Number(form.discount_value) || 0,
        coupon_code: form.coupon_code || null,
        active: !!form.active,
        ends_at: form.ends_at ? new Date(form.ends_at).toISOString() : null,
      };
      if (isEdit) {
        const { error } = await supabase.from("saas_offers").update(payload).eq("id", form.id);
        if (error) { toast.error("Erro ao salvar", { description: error.message }); return; }
        await fetch("/api/offers", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: form.id, active: !!form.active }) });
        toast.success("Oferta atualizada.");
      } else {
        const res = await fetch("/api/offers", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...payload, ends_at: form.ends_at || null }),
        }).then((r) => r.json());
        if (res.error) { toast.error("Erro ao criar", { description: res.error }); return; }
        if (res.stripe) toast.success(`Oferta criada! Cupom ${res.code} ativo na Stripe.`);
        else toast.warning(`Oferta criada; cupom Stripe falhou: ${res.stripeError ?? "—"}`);
      }
      setOpen(false);
      router.refresh();
    } finally { setSaving(false); }
  }

  async function remove(o: Offer) {
    if (!confirm(`Remover a oferta "${o.title}"? O cupom será desativado na Stripe.`)) return;
    const res = await fetch("/api/offers", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: o.id }) }).then((r) => r.json());
    if (res.error) { toast.error("Erro ao remover", { description: res.error }); return; }
    toast.success("Oferta removida e cupom desativado.");
    router.refresh();
  }

  const discountLabel = (o: Offer) =>
    o.discount_type === "percent" ? `${o.discount_value}%` : o.discount_type === "fixed" ? `R$ ${o.discount_value}` : o.coupon_code || "cupom";

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold">Ofertas e promoções</h2>
          <p className="text-muted-foreground text-sm">{offers.length} oferta(s)</p>
        </div>
        <Button onClick={openNew}>
          <Plus className="size-4" /> Nova oferta
        </Button>
      </div>

      <div className="rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Oferta</TableHead>
              <TableHead>Produto</TableHead>
              <TableHead>Desconto</TableHead>
              <TableHead>Cupom</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Expira</TableHead>
              <TableHead className="text-right">Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {offers.map((o) => (
              <TableRow key={o.id}>
                <TableCell className="font-medium">{o.title}</TableCell>
                <TableCell className="text-muted-foreground">{productName(o.product_id)}</TableCell>
                <TableCell>{discountLabel(o)}</TableCell>
                <TableCell className="text-muted-foreground">{o.coupon_code ?? "—"}</TableCell>
                <TableCell>
                  <Badge variant={o.active ? "default" : "outline"}>{o.active ? "ativa" : "inativa"}</Badge>
                </TableCell>
                <TableCell className="text-muted-foreground">{o.ends_at ? new Date(o.ends_at).toLocaleDateString("pt-BR") : "—"}</TableCell>
                <TableCell className="text-right">
                  <div className="flex justify-end gap-1">
                    <Button size="icon" variant="ghost" onClick={() => openEdit(o)}><Pencil className="size-4" /></Button>
                    <Button size="icon" variant="ghost" onClick={() => remove(o)}><Trash2 className="text-destructive size-4" /></Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
            {offers.length === 0 && (
              <TableRow><TableCell colSpan={7} className="text-muted-foreground text-center">Nenhuma oferta. Clique em “Nova oferta”.</TableCell></TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader><DialogTitle>{isEdit ? "Editar oferta" : "Nova oferta"}</DialogTitle></DialogHeader>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <F label="Título" full><Input value={form.title} onChange={(e) => set("title", e.target.value)} /></F>
            <F label="Produto"><NativeSelect className="w-full" value={form.product_id} onChange={(e) => set("product_id", e.target.value)}>
              <option value="">(geral)</option>
              {products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </NativeSelect></F>
            <F label="Tipo"><NativeSelect className="w-full" value={form.discount_type} onChange={(e) => set("discount_type", e.target.value)}>
              <option value="percent">Percentual</option>
              <option value="fixed">Valor fixo</option>
              <option value="coupon">Cupom</option>
            </NativeSelect></F>
            <F label="Valor do desconto"><Input type="number" step="0.01" value={form.discount_value} onChange={(e) => set("discount_value", e.target.value)} /></F>
            <F label="Código do cupom"><Input value={form.coupon_code ?? ""} onChange={(e) => set("coupon_code", e.target.value)} placeholder="BEMVINDO10" /></F>
            <F label="Expira em"><Input type="date" value={form.ends_at ?? ""} onChange={(e) => set("ends_at", e.target.value)} /></F>
            <F label="Ativa"><NativeSelect className="w-full" value={form.active ? "1" : "0"} onChange={(e) => set("active", e.target.value === "1")}>
              <option value="1">Sim</option><option value="0">Não</option>
            </NativeSelect></F>
            <F label="Descrição" full><Textarea rows={2} value={form.description ?? ""} onChange={(e) => set("description", e.target.value)} /></F>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)} disabled={saving}>Cancelar</Button>
            <Button onClick={save} disabled={saving}>{saving && <Loader2 className="size-4 animate-spin" />}{isEdit ? "Salvar" : "Criar"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function F({ label, children, full }: { label: string; children: React.ReactNode; full?: boolean }) {
  return (
    <div className={`flex flex-col gap-1.5 ${full ? "sm:col-span-2" : ""}`}>
      <Label className="text-xs">{label}</Label>
      {children}
    </div>
  );
}
