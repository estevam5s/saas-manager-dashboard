"use client";

import * as React from "react";

import { Loader2, Mail, Plus, Send, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import { createClient } from "@/lib/supabase/client";

type Campaign = {
  id: string;
  name: string;
  subject: string | null;
  body: string | null;
  audience: string;
  status: string;
  recipients: number;
  sent_at: string | null;
  created_at: string;
};

const STATUS: Record<string, "secondary" | "outline" | "default"> = { rascunho: "outline", enviada: "default", agendada: "secondary" };

export function CampaignsManager({ initial, audienceCount }: { initial: Campaign[]; audienceCount: number }) {
  const supabase = React.useMemo(() => createClient(), []);
  const [items, setItems] = React.useState<Campaign[]>(initial);
  const [open, setOpen] = React.useState(false);
  const [form, setForm] = React.useState({ name: "", subject: "", body: "", audience: "todos" });

  async function create() {
    if (!form.name.trim()) return toast.error("Dê um nome à campanha");
    const { data, error } = await supabase
      .from("campaigns")
      .insert({ name: form.name.trim(), subject: form.subject.trim(), body: form.body.trim(), audience: form.audience, status: "rascunho" })
      .select("*")
      .single();
    if (error) return toast.error("Erro", { description: error.message });
    setItems((c) => [data as Campaign, ...c]);
    setForm({ name: "", subject: "", body: "", audience: "todos" });
    setOpen(false);
    toast.success("Campanha criada");
  }

  async function sendNow(c: Campaign) {
    const recipients = audienceCount;
    setItems((arr) => arr.map((x) => (x.id === c.id ? { ...x, status: "enviada", sent_at: new Date().toISOString(), recipients } : x)));
    await supabase.from("campaigns").update({ status: "enviada", sent_at: new Date().toISOString(), recipients }).eq("id", c.id);
    toast.success(`Campanha marcada como enviada para ${recipients} destinatário(s)`);
  }

  async function remove(c: Campaign) {
    setItems((arr) => arr.filter((x) => x.id !== c.id));
    await supabase.from("campaigns").delete().eq("id", c.id);
  }

  const sent = items.filter((c) => c.status === "enviada").length;

  return (
    <div className="@container/main flex flex-col gap-4 md:gap-6">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl tracking-tight">Campanhas</h1>
          <p className="text-muted-foreground text-sm">{items.length} campanha(s) · {sent} enviada(s) · {audienceCount} contato(s) na base</p>
        </div>
        <Button onClick={() => setOpen((v) => !v)}>
          <Plus className="size-4" /> Nova campanha
        </Button>
      </div>

      {open && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Nova campanha</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <div className="flex flex-col gap-2 sm:flex-row">
              <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Nome interno" className="flex-1" />
              <NativeSelect className="sm:w-44" value={form.audience} onChange={(e) => setForm({ ...form, audience: e.target.value })}>
                <option value="todos">Todos os contatos</option>
                <option value="clientes">Apenas clientes</option>
                <option value="leads">Apenas leads</option>
              </NativeSelect>
            </div>
            <Input value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} placeholder="Assunto do e-mail" />
            <Textarea value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} placeholder="Conteúdo da mensagem…" rows={5} />
            <div className="flex gap-2">
              <Button onClick={create}>Salvar rascunho</Button>
              <Button variant="ghost" onClick={() => setOpen(false)}>Cancelar</Button>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {items.length === 0 && <p className="text-muted-foreground col-span-full py-10 text-center text-sm">Nenhuma campanha ainda.</p>}
        {items.map((c) => (
          <Card key={c.id} className="group">
            <CardHeader>
              <div className="flex items-start justify-between gap-2">
                <CardTitle className="flex items-center gap-2 text-base">
                  <Mail className="text-muted-foreground size-4" /> {c.name}
                </CardTitle>
                <Badge variant={STATUS[c.status] ?? "outline"}>{c.status}</Badge>
              </div>
            </CardHeader>
            <CardContent className="flex flex-col gap-2 text-sm">
              <div className="font-medium">{c.subject || "—"}</div>
              <p className="text-muted-foreground line-clamp-2 text-xs">{c.body || "Sem conteúdo"}</p>
              <div className="text-muted-foreground flex items-center gap-3 text-xs">
                <span>Público: {c.audience}</span>
                {c.status === "enviada" && <span>{c.recipients} env.</span>}
              </div>
              <div className="mt-1 flex gap-2">
                {c.status !== "enviada" && (
                  <Button size="sm" onClick={() => sendNow(c)}>
                    <Send className="size-3.5" /> Enviar
                  </Button>
                )}
                <Button size="sm" variant="ghost" onClick={() => remove(c)} className="text-muted-foreground hover:text-destructive">
                  <Trash2 className="size-3.5" />
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
