"use client";

import { useState } from "react";

import { useRouter } from "next/navigation";

import { Copy, Loader2, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Bloco, Grade, Numero, Selo, Topo, Vazio } from "@/components/bento";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { brl, dataBR, diaSP } from "@/lib/formatos";
import { createClient } from "@/lib/supabase/client";

type Offer = Record<string, any>;
const EMPTY: Offer = {
  product_id: "",
  title: "",
  description: "",
  discount_type: "percent",
  discount_value: 0,
  coupon_code: "",
  active: true,
  ends_at: "",
};

export function OffersManager({ offers, products }: { offers: Offer[]; products: { id: string; name: string }[] }) {
  const router = useRouter();
  const supabase = createClient();
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<Offer>(EMPTY);
  const isEdit = Boolean(form.id);
  const set = (k: string, v: any) => setForm((f) => ({ ...f, [k]: v }));
  const productName = (id: string) => products.find((p) => p.id === id)?.name ?? "Todos";

  function openNew() {
    setForm({ ...EMPTY, product_id: products[0]?.id ?? "" });
    setOpen(true);
  }
  function openEdit(o: Offer) {
    setForm({ ...EMPTY, ...o, ends_at: o.ends_at ? diaSP(new Date(o.ends_at)) : "" });
    setOpen(true);
  }

  async function save() {
    if (!form.title) {
      toast.error("Informe um título.");
      return;
    }
    setSaving(true);
    try {
      // Vale até o fim do dia escolhido, no horário de Brasília.
      const fim = form.ends_at ? new Date(`${form.ends_at}T23:59:59-03:00`).toISOString() : null;
      const payload: Offer = {
        product_id: form.product_id || null,
        title: form.title,
        description: form.description || null,
        discount_type: form.discount_type,
        discount_value: Number(form.discount_value) || 0,
        coupon_code: form.coupon_code || null,
        active: !!form.active,
        ends_at: fim,
      };
      if (isEdit) {
        const { error } = await supabase.from("saas_offers").update(payload).eq("id", form.id);
        if (error) {
          toast.error("Erro ao salvar", { description: error.message });
          return;
        }
        await fetch("/api/offers", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: form.id, active: !!form.active }),
        });
        toast.success("Oferta atualizada.");
      } else {
        const res = await fetch("/api/offers", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...payload, ends_at: fim }),
        }).then((r) => r.json());
        if (res.error) {
          toast.error("Erro ao criar", { description: res.error });
          return;
        }
        if (res.stripe) toast.success(`Oferta criada! Cupom ${res.code} ativo na Stripe.`);
        else
          toast.warning("Oferta criada sem cupom", {
            description: `A Stripe recusou o cupom, então o código ainda não funciona. ${res.stripeError ?? ""}`,
          });
      }
      setOpen(false);
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  async function remove(o: Offer) {
    if (!confirm(`Remover a oferta "${o.title}"? O cupom será desativado na Stripe.`)) return;
    const res = await fetch("/api/offers", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: o.id }),
    }).then((r) => r.json());
    if (res.error) {
      toast.error("Erro ao remover", { description: res.error });
      return;
    }
    toast.success("Oferta removida e cupom desativado.");
    router.refresh();
  }

  const discountLabel = (o: Offer) =>
    o.discount_type === "percent"
      ? `${o.discount_value}%`
      : o.discount_type === "fixed"
        ? brl(Number(o.discount_value))
        : o.coupon_code || "cupom";

  const vencida = (o: Offer) => !!o.ends_at && new Date(o.ends_at) < new Date();
  const valendo = offers.filter((o) => o.active && !vencida(o));
  const logo = valendo.filter((o) => o.ends_at).sort((a, b) => String(a.ends_at).localeCompare(String(b.ends_at)))[0];

  return (
    <div className="flex flex-col gap-3">
      <Topo
        titulo="Ofertas"
        texto="Descontos com cupom. Ao criar, o cupom nasce na Stripe e o cliente digita o código no pagamento."
      >
        <Button onClick={openNew}>
          <Plus className="size-4" /> Nova oferta
        </Button>
      </Topo>
      <Grade>
        <Numero tom="cor" rotulo="Valendo agora" valor={valendo.length} />
        <Numero rotulo="Cadastradas" valor={offers.length} nota={`${offers.filter(vencida).length} vencidas`} />
        <Numero
          rotulo="Próxima a vencer"
          valor={logo ? dataBR(logo.ends_at) : "nenhuma"}
          nota={logo?.title}
          className="sm:col-span-2"
        />
      </Grade>

      <Bloco titulo="Todas as ofertas">
        {offers.length === 0 ? (
          <Vazio
            acao={
              <Button variant="outline" onClick={openNew}>
                <Plus className="size-4" /> Criar a primeira
              </Button>
            }
          >
            Nenhuma oferta ainda. Uma oferta tem um desconto, um código e, se você quiser, uma data para acabar.
          </Vazio>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Oferta</TableHead>
                  <TableHead>Produto</TableHead>
                  <TableHead>Desconto</TableHead>
                  <TableHead>Código</TableHead>
                  <TableHead>Situação</TableHead>
                  <TableHead>Vale até</TableHead>
                  <TableHead className="text-right">
                    <span className="sr-only">Ações</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {offers.map((o) => (
                  <TableRow key={o.id}>
                    <TableCell className="font-medium">{o.title}</TableCell>
                    <TableCell className="text-muted-foreground">{productName(o.product_id)}</TableCell>
                    <TableCell className="font-mono tabular-nums">{discountLabel(o)}</TableCell>
                    <TableCell>
                      {o.coupon_code ? (
                        <button
                          type="button"
                          title="Copiar o código"
                          className="inline-flex min-h-9 items-center gap-1.5 font-mono text-[13px] hover:underline"
                          onClick={() =>
                            navigator.clipboard.writeText(o.coupon_code).then(() => toast.success("Código copiado."))
                          }
                        >
                          {o.coupon_code} <Copy className="size-3 text-muted-foreground" aria-hidden />
                        </button>
                      ) : (
                        <span className="text-muted-foreground">sem código</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <Selo tom={vencida(o) ? "atencao" : o.active ? "bom" : "neutro"}>
                        {vencida(o) ? "vencida" : o.active ? "valendo" : "desligada"}
                      </Selo>
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {o.ends_at ? dataBR(o.ends_at) : "sem prazo"}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => openEdit(o)}
                          aria-label={`Editar ${o.title}`}
                        >
                          <Pencil className="size-4" />
                        </Button>
                        <Button size="icon" variant="ghost" onClick={() => remove(o)} aria-label={`Remover ${o.title}`}>
                          <Trash2 className="size-4 text-destructive" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </Bloco>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{isEdit ? "Editar oferta" : "Nova oferta"}</DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <F label="Título" full>
              <Input value={form.title} onChange={(e) => set("title", e.target.value)} />
            </F>
            <F label="Produto">
              <NativeSelect
                className="w-full"
                value={form.product_id}
                onChange={(e) => set("product_id", e.target.value)}
              >
                <option value="">(geral)</option>
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </NativeSelect>
            </F>
            <F label="Tipo">
              <NativeSelect
                className="w-full"
                disabled={isEdit}
                value={form.discount_type}
                onChange={(e) => set("discount_type", e.target.value)}
              >
                <option value="percent">Percentual</option>
                <option value="fixed">Valor fixo</option>
                <option value="coupon">Cupom</option>
              </NativeSelect>
            </F>
            <F label="Valor do desconto">
              <Input
                type="number"
                step="0.01"
                min="0"
                disabled={isEdit}
                value={form.discount_value}
                onChange={(e) => set("discount_value", e.target.value)}
              />
            </F>
            <F label="Código do cupom">
              <Input
                disabled={isEdit}
                value={form.coupon_code ?? ""}
                onChange={(e) => set("coupon_code", e.target.value)}
                placeholder="BEMVINDO10"
              />
            </F>
            <F label="Vale até">
              <Input type="date" value={form.ends_at ?? ""} onChange={(e) => set("ends_at", e.target.value)} />
            </F>
            <F label="Ativa">
              <NativeSelect
                className="w-full"
                value={form.active ? "1" : "0"}
                onChange={(e) => set("active", e.target.value === "1")}
              >
                <option value="1">Sim</option>
                <option value="0">Não</option>
              </NativeSelect>
            </F>
            <F label="Descrição" full>
              <Textarea rows={2} value={form.description ?? ""} onChange={(e) => set("description", e.target.value)} />
            </F>
          </div>
          {isEdit && (
            <p className="text-[13px] text-muted-foreground">
              A Stripe não deixa mudar o desconto nem o código de um cupom pronto. Para outro valor, crie uma oferta
              nova e desligue esta.
            </p>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)} disabled={saving}>
              Cancelar
            </Button>
            <Button onClick={save} disabled={saving}>
              {saving && <Loader2 className="size-4 animate-spin" />}
              {isEdit ? "Salvar" : "Criar"}
            </Button>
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
