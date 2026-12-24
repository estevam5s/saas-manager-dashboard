"use client";

import * as React from "react";

import { Loader2, MessageSquarePlus, Send } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

type Thread = {
  id: string;
  contact_name: string | null;
  contact_email: string | null;
  subject: string | null;
  status: string;
  updated_at: string;
};
type Msg = { id: string; sender: string; body: string; created_at: string };

export function ChatInbox() {
  const supabase = React.useMemo(() => createClient(), []);
  const [threads, setThreads] = React.useState<Thread[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [active, setActive] = React.useState<string | null>(null);
  const [messages, setMessages] = React.useState<Msg[]>([]);
  const [reply, setReply] = React.useState("");
  const [creating, setCreating] = React.useState(false);
  const [form, setForm] = React.useState({ name: "", email: "", subject: "" });

  const loadThreads = React.useCallback(() => {
    supabase
      .from("chat_threads")
      .select("id,contact_name,contact_email,subject,status,updated_at")
      .order("updated_at", { ascending: false })
      .then(({ data }) => {
        setThreads((data as Thread[]) ?? []);
        setLoading(false);
      });
  }, [supabase]);

  React.useEffect(() => loadThreads(), [loadThreads]);

  React.useEffect(() => {
    if (!active) return setMessages([]);
    supabase
      .from("chat_thread_messages")
      .select("id,sender,body,created_at")
      .eq("thread_id", active)
      .order("created_at", { ascending: true })
      .then(({ data }) => setMessages((data as Msg[]) ?? []));
  }, [active, supabase]);

  async function createThread() {
    if (!form.name.trim()) return;
    const { data } = await supabase
      .from("chat_threads")
      .insert({ contact_name: form.name.trim(), contact_email: form.email.trim() || null, subject: form.subject.trim() || "Sem assunto", status: "aberto" })
      .select("id,contact_name,contact_email,subject,status,updated_at")
      .single();
    if (data) {
      setThreads((t) => [data as Thread, ...t]);
      setActive((data as Thread).id);
    }
    setForm({ name: "", email: "", subject: "" });
    setCreating(false);
  }

  async function send() {
    if (!reply.trim() || !active) return;
    const body = reply.trim();
    setReply("");
    const { data } = await supabase.from("chat_thread_messages").insert({ thread_id: active, sender: "admin", body }).select("id,sender,body,created_at").single();
    if (data) setMessages((m) => [...m, data as Msg]);
    await supabase.from("chat_threads").update({ updated_at: new Date().toISOString() }).eq("id", active);
  }

  async function setStatus(status: string) {
    if (!active) return;
    setThreads((t) => t.map((x) => (x.id === active ? { ...x, status } : x)));
    await supabase.from("chat_threads").update({ status }).eq("id", active);
  }

  const current = threads.find((t) => t.id === active);

  return (
    <div className="flex h-full flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl tracking-tight">Atendimento</h1>
          <p className="text-muted-foreground text-sm">Conversas de suporte dos seus clientes</p>
        </div>
        <Button size="sm" onClick={() => setCreating((v) => !v)}>
          <MessageSquarePlus className="size-4" /> Nova conversa
        </Button>
      </div>

      {creating && (
        <div className="bg-muted/40 flex flex-col gap-2 rounded-lg border p-3 sm:flex-row">
          <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Nome do contato" />
          <Input value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="E-mail (opcional)" />
          <Input value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} placeholder="Assunto" />
          <Button onClick={createThread}>Criar</Button>
        </div>
      )}

      <div className="grid min-h-0 flex-1 grid-cols-1 gap-3 md:grid-cols-[20rem_1fr]">
        <div className="flex min-h-0 flex-col overflow-y-auto rounded-lg border">
          {loading && (
            <div className="text-muted-foreground flex items-center justify-center gap-2 p-8 text-sm">
              <Loader2 className="size-4 animate-spin" /> Carregando…
            </div>
          )}
          {!loading && threads.length === 0 && <div className="text-muted-foreground p-8 text-center text-sm">Nenhuma conversa.</div>}
          {threads.map((t) => (
            <button
              key={t.id}
              onClick={() => setActive(t.id)}
              className={cn("flex flex-col gap-1 border-b p-3 text-left transition-colors hover:bg-muted/40", active === t.id && "bg-muted/60")}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="truncate text-sm font-medium">{t.contact_name ?? "Anônimo"}</span>
                <Badge variant={t.status === "aberto" ? "secondary" : "outline"} className="text-[10px]">{t.status}</Badge>
              </div>
              <span className="text-muted-foreground truncate text-xs">{t.subject}</span>
            </button>
          ))}
        </div>

        <div className="flex min-h-0 flex-col rounded-lg border">
          {!current ? (
            <div className="text-muted-foreground flex flex-1 items-center justify-center text-sm">Selecione uma conversa</div>
          ) : (
            <>
              <div className="flex items-center justify-between gap-2 border-b p-3">
                <div className="min-w-0">
                  <div className="truncate text-sm font-medium">{current.subject}</div>
                  <div className="text-muted-foreground truncate text-xs">{current.contact_name} · {current.contact_email ?? "sem e-mail"}</div>
                </div>
                <Button size="sm" variant="outline" onClick={() => setStatus(current.status === "aberto" ? "resolvido" : "aberto")}>
                  {current.status === "aberto" ? "Marcar resolvido" : "Reabrir"}
                </Button>
              </div>
              <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto p-4">
                {messages.length === 0 && <div className="text-muted-foreground text-center text-sm">Sem mensagens. Responda abaixo.</div>}
                {messages.map((m) => (
                  <div key={m.id} className={cn("max-w-[80%] rounded-lg px-3 py-2 text-sm", m.sender === "admin" ? "bg-primary text-primary-foreground self-end" : "bg-muted self-start")}>
                    {m.body}
                  </div>
                ))}
              </div>
              <div className="flex items-end gap-2 border-t p-3">
                <Textarea value={reply} onChange={(e) => setReply(e.target.value)} onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && (e.preventDefault(), send())} placeholder="Escreva uma resposta…" className="min-h-10 flex-1 resize-none" rows={1} />
                <Button size="icon" onClick={send}><Send className="size-4" /></Button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
