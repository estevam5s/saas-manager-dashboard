"use client";

import { useEffect, useMemo, useRef, useState } from "react";

import {
  Bot, Send, Loader2, Search, Circle, CheckCircle2, ShoppingBag, DollarSign,
  Users, Server, Workflow, Sparkles, Building2,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

type Agent = { id: string; name: string; role?: string; department?: string; description?: string };
type Ctx = {
  saas?: { total: number; ativos: number; clientes: number; mrr_cents: number; itens: { name: string; clients: number | null; monthly_revenue: number | null; category: string | null }[] };
  campaigns?: { total: number; gasto_cents: number; receita_cents: number; leads: number; ativas: number; rascunhos: number };
  infra?: { vps?: { cpu: number; ram: number; disco: number; uptime_dias: number; containers: number }; n8n?: { workflows: number; ativos: number } };
};
type Msg = { role: "user" | "agent"; text: string };

const brl = (c: number) => (c / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });

export function AgentsConsole() {
  const [status, setStatus] = useState<{ connected?: boolean } | null>(null);
  const [agents, setAgents] = useState<Agent[]>([]);
  const [ctx, setCtx] = useState<Ctx>({});
  const [q, setQ] = useState("");
  const [selected, setSelected] = useState<Agent | null>(null);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const chatRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetch("/api/agents?view=status").then((r) => r.json()).then(setStatus).catch(() => {});
    fetch("/api/agents?view=agents").then((r) => r.json()).then((d) => setAgents(d.agents || [])).catch(() => {});
    fetch("/api/agents/context").then((r) => r.json()).then(setCtx).catch(() => {});
  }, []);
  useEffect(() => { chatRef.current?.scrollTo(0, chatRef.current.scrollHeight); }, [msgs]);

  const byDept = useMemo(() => {
    const t = q.trim().toLowerCase();
    const list = agents.filter((a) => !t || a.name.toLowerCase().includes(t) || (a.role || "").toLowerCase().includes(t) || (a.department || "").toLowerCase().includes(t));
    const m: Record<string, Agent[]> = {};
    for (const a of list) { const k = a.department || "Geral"; (m[k] ||= []).push(a); }
    return m;
  }, [agents, q]);

  async function send() {
    const message = input.trim();
    if (!message || sending) return;
    setInput("");
    setMsgs((m) => [...m, { role: "user", text: message }]);
    setSending(true);
    try {
      const r = await fetch("/api/agents/chat", { method: "POST", body: JSON.stringify({ agentId: selected?.id, message }) });
      const d = await r.json();
      const reply = d.reply || d.response || d.message || d.error || "(sem resposta)";
      setMsgs((m) => [...m, { role: "agent", text: typeof reply === "string" ? reply : JSON.stringify(reply) }]);
    } catch {
      setMsgs((m) => [...m, { role: "agent", text: "Erro ao falar com o agente." }]);
    } finally { setSending(false); }
  }

  const s = ctx.saas, c = ctx.campaigns, infra = ctx.infra;
  const roas = c && c.gasto_cents > 0 ? (c.receita_cents / c.gasto_cents).toFixed(2) + "x" : "—";

  return (
    <div className="flex flex-col gap-4 md:gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight"><Bot className="size-6" /> Agentes</h1>
          <p className="text-muted-foreground text-sm">Escritório de agentes IA (OpenClaw) com acesso aos seus SaaS, campanhas e infraestrutura.</p>
        </div>
        <Badge variant="outline" className={status?.connected ? "text-emerald-500" : "text-muted-foreground"}>
          {status?.connected ? <CheckCircle2 className="mr-1 size-3.5" /> : <Circle className="mr-1 size-3.5" />}
          {status?.connected ? "Gateway conectado" : "Gateway offline"}
        </Badge>
      </div>

      {/* Relatório executivo (o que os agents acessam) */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <MetricCard icon={ShoppingBag} label="SaaS ativos" value={s ? `${s.ativos}/${s.total}` : "—"} />
        <MetricCard icon={Users} label="Clientes" value={s ? String(s.clientes) : "—"} />
        <MetricCard icon={DollarSign} label="MRR" value={s ? brl(s.mrr_cents) : "—"} />
        <MetricCard icon={Sparkles} label="ROAS campanhas" value={roas} />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* Coluna 1: agentes */}
        <Card className="lg:col-span-1">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Agentes ({agents.length})</CardTitle>
            <div className="relative mt-1">
              <Search className="text-muted-foreground absolute left-2.5 top-1/2 size-4 -translate-y-1/2" />
              <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar agente/depto…" className="h-8 pl-8 text-xs" />
            </div>
          </CardHeader>
          <CardContent className="max-h-[440px] space-y-3 overflow-y-auto">
            {Object.entries(byDept).slice(0, 40).map(([dept, list]) => (
              <div key={dept}>
                <p className="text-muted-foreground mb-1 flex items-center gap-1 text-[11px] font-medium uppercase tracking-wide"><Building2 className="size-3" /> {dept}</p>
                <div className="space-y-1">
                  {list.map((a) => (
                    <button key={a.id} onClick={() => setSelected(a)}
                      className={`w-full rounded-md px-2 py-1.5 text-left text-xs transition ${selected?.id === a.id ? "bg-primary/10 text-foreground" : "hover:bg-muted text-muted-foreground"}`}>
                      <span className="text-foreground block truncate font-medium">{a.name}</span>
                      {a.role && <span className="block truncate text-[10px]">{a.role}</span>}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Coluna 2: chat */}
        <Card className="flex flex-col lg:col-span-2">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm">
              <Bot className="size-4" /> {selected ? selected.name : "Escritório (agente principal)"}
            </CardTitle>
            {selected?.description && <p className="text-muted-foreground line-clamp-2 text-[11px]">{selected.description}</p>}
          </CardHeader>
          <CardContent className="flex min-h-[360px] flex-1 flex-col">
            <div ref={chatRef} className="flex-1 space-y-2 overflow-y-auto pr-1">
              {msgs.length === 0 && <p className="text-muted-foreground py-10 text-center text-xs">Peça um relatório, análise de um SaaS, status da infra, ou uma tarefa. Ex.: “quantos clientes temos no total e qual o MRR?”</p>}
              {msgs.map((m, i) => (
                <div key={i} className={`max-w-[85%] rounded-lg px-3 py-2 text-sm ${m.role === "user" ? "bg-primary text-primary-foreground ml-auto" : "bg-muted"}`}>
                  <p className="whitespace-pre-wrap">{m.text}</p>
                </div>
              ))}
              {sending && <div className="bg-muted flex w-fit items-center gap-2 rounded-lg px-3 py-2 text-sm"><Loader2 className="size-4 animate-spin" /> pensando…</div>}
            </div>
            <div className="mt-3 flex gap-2">
              <Input value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => e.key === "Enter" && send()} placeholder="Mensagem para o agente…" disabled={sending} />
              <Button onClick={send} disabled={sending || !input.trim()}><Send className="size-4" /></Button>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Infra + SaaS que os agents gerenciam */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader className="pb-2"><CardTitle className="flex items-center gap-2 text-sm"><Server className="size-4" /> Infraestrutura</CardTitle></CardHeader>
          <CardContent className="space-y-1.5 text-sm">
            {infra?.vps ? (
              <>
                <Row label="VPS CPU" value={`${infra.vps.cpu}%`} />
                <Row label="VPS RAM" value={`${infra.vps.ram}%`} />
                <Row label="VPS Disco" value={`${infra.vps.disco}%`} />
                <Row label="Uptime" value={`${infra.vps.uptime_dias} d`} />
                <Row label="Containers" value={String(infra.vps.containers)} />
              </>
            ) : <p className="text-muted-foreground text-xs">VPS: sem dados.</p>}
            {infra?.n8n && <Row label="N8N workflows" value={`${infra.n8n.ativos}/${infra.n8n.workflows} ativos`} icon={Workflow} />}
          </CardContent>
        </Card>
        <Card className="lg:col-span-2">
          <CardHeader className="pb-2"><CardTitle className="text-sm">SaaS sob gestão dos agents ({s?.total ?? 0})</CardTitle></CardHeader>
          <CardContent className="max-h-[260px] overflow-y-auto">
            <div className="space-y-1">
              {(s?.itens || []).slice(0, 30).map((p) => (
                <div key={p.name} className="flex items-center justify-between gap-2 border-b py-1.5 text-sm last:border-0">
                  <span className="truncate">{p.name}{p.category ? <span className="text-muted-foreground text-[11px]"> · {p.category}</span> : null}</span>
                  <span className="text-muted-foreground shrink-0 text-xs">{p.clients ?? 0} clientes · {brl(p.monthly_revenue || 0)}/mês</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function MetricCard({ icon: Icon, label, value }: { icon: React.ComponentType<{ className?: string }>; label: string; value: string }) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-muted-foreground text-xs font-medium">{label}</CardTitle>
        <Icon className="text-muted-foreground size-4" />
      </CardHeader>
      <CardContent><p className="text-xl font-bold">{value}</p></CardContent>
    </Card>
  );
}
function Row({ label, value, icon: Icon }: { label: string; value: string; icon?: React.ComponentType<{ className?: string }> }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-muted-foreground flex items-center gap-1.5 text-xs">{Icon ? <Icon className="size-3.5" /> : null}{label}</span>
      <span className="font-medium">{value}</span>
    </div>
  );
}
