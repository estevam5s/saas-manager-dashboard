"use client";

import { useEffect, useState } from "react";

import Link from "next/link";

import { Check, KanbanSquare, Loader2, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import { createClient } from "@/lib/supabase/client";

type EnvVar = { id: string; key: string; value: string | null; category: string; is_secret: boolean };
type Task = {
  id: string;
  title: string;
  detail: string | null;
  status: string;
  priority: string;
  sort_order: number;
};

const mask = (v: string | null, secret: boolean) =>
  !v ? "" : secret && v.length > 8 ? v.slice(0, 4) + "••••" + v.slice(-3) : v;

const STATUS: Record<string, { label: string; variant: "default" | "secondary" | "outline" }> = {
  pendente: { label: "Pendente", variant: "outline" },
  em_andamento: { label: "Em andamento", variant: "secondary" },
  concluida: { label: "Concluída", variant: "default" },
};
const PRIORITY: Record<string, string> = { baixa: "Baixa", media: "Média", alta: "Alta" };

export function SaasEnvTasks({ productId, slug }: { productId: string; slug: string }) {
  const supabase = createClient();
  const [envs, setEnvs] = useState<EnvVar[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);

  // form .env
  const [ek, setEk] = useState("");
  const [ev, setEv] = useState("");
  const [ecat, setEcat] = useState("env");
  const [esecret, setEsecret] = useState(true);

  // form tarefa
  const [tt, setTt] = useState("");
  const [td, setTd] = useState("");
  const [tprio, setTprio] = useState("media");

  async function load() {
    setLoading(true);
    const [e, t] = await Promise.all([
      supabase.from("saas_env_vars").select("*").eq("product_id", productId).order("category"),
      supabase.from("saas_tasks").select("*").eq("product_id", productId).order("sort_order"),
    ]);
    setEnvs((e.data as EnvVar[]) ?? []);
    setTasks((t.data as Task[]) ?? []);
    setLoading(false);
  }
  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [productId]);

  async function addEnv() {
    if (!ek.trim()) return toast.error("Informe a chave (KEY).");
    const { error } = await supabase
      .from("saas_env_vars")
      .insert({ product_id: productId, key: ek.trim(), value: ev.trim() || null, category: ecat, is_secret: esecret });
    if (error) return toast.error("Erro ao salvar", { description: error.message });
    setEk("");
    setEv("");
    toast.success("Variável salva.");
    load();
  }
  async function delEnv(id: string) {
    await supabase.from("saas_env_vars").delete().eq("id", id);
    load();
  }

  async function addTask() {
    if (!tt.trim()) return toast.error("Informe o título da tarefa.");
    const { error } = await supabase
      .from("saas_tasks")
      .insert({ product_id: productId, title: tt.trim(), detail: td.trim() || null, priority: tprio, sort_order: tasks.length + 1 });
    if (error) return toast.error("Erro ao salvar", { description: error.message });
    setTt("");
    setTd("");
    toast.success("Tarefa adicionada.");
    load();
  }
  async function cycleStatus(t: Task) {
    const next = t.status === "pendente" ? "em_andamento" : t.status === "em_andamento" ? "concluida" : "pendente";
    await supabase.from("saas_tasks").update({ status: next, updated_at: new Date().toISOString() }).eq("id", t.id);
    load();
  }
  async function delTask(id: string) {
    await supabase.from("saas_tasks").delete().eq("id", id);
    load();
  }

  if (loading) {
    return (
      <div className="text-muted-foreground flex items-center gap-2 py-6 text-sm">
        <Loader2 className="size-4 animate-spin" /> Carregando…
      </div>
    );
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {/* ===== Variáveis .env ===== */}
      <div>
        <h3 className="mb-1 text-sm font-semibold">Variáveis .env</h3>
        <p className="text-muted-foreground mb-3 text-xs">
          Guarde a configuração deste SaaS (chaves usadas só no servidor). Secretas ficam mascaradas.
        </p>
        <div className="mb-3 flex flex-col gap-2">
          {envs.length === 0 && <p className="text-muted-foreground text-xs">Nenhuma variável ainda.</p>}
          {envs.map((e) => (
            <div key={e.id} className="flex items-center gap-2 rounded-md border bg-card p-2 text-xs">
              <Badge variant="outline" className="shrink-0 text-[10px]">
                {e.category}
              </Badge>
              <span className="font-mono font-medium">{e.key}</span>
              <span className="text-muted-foreground truncate font-mono">{mask(e.value, e.is_secret)}</span>
              <Button size="icon" variant="ghost" className="ml-auto size-7" onClick={() => delEnv(e.id)}>
                <Trash2 className="text-destructive size-3.5" />
              </Button>
            </div>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-2 rounded-lg border p-3">
          <div className="col-span-2 flex flex-col gap-1">
            <Label className="text-[11px]">Chave (KEY)</Label>
            <Input className="h-8 font-mono text-xs" value={ek} onChange={(e) => setEk(e.target.value.toUpperCase())} placeholder="SUPABASE_URL" />
          </div>
          <div className="col-span-2 flex flex-col gap-1">
            <Label className="text-[11px]">Valor</Label>
            <Input className="h-8 font-mono text-xs" value={ev} onChange={(e) => setEv(e.target.value)} placeholder="https://… / sk_… / sbp_…" />
          </div>
          <div className="flex flex-col gap-1">
            <Label className="text-[11px]">Categoria</Label>
            <NativeSelect className="h-8 text-xs" value={ecat} onChange={(e) => setEcat(e.target.value)}>
              <option value="env">env</option>
              <option value="supabase">supabase</option>
              <option value="stripe">stripe</option>
              <option value="api">api</option>
              <option value="other">outro</option>
            </NativeSelect>
          </div>
          <div className="flex flex-col gap-1">
            <Label className="text-[11px]">Secreta?</Label>
            <NativeSelect className="h-8 text-xs" value={esecret ? "1" : "0"} onChange={(e) => setEsecret(e.target.value === "1")}>
              <option value="1">Sim</option>
              <option value="0">Não</option>
            </NativeSelect>
          </div>
          <Button size="sm" className="col-span-2 mt-1" onClick={addEnv}>
            <Plus className="size-4" /> Adicionar variável
          </Button>
        </div>
      </div>

      {/* ===== Tarefas de melhoria ===== */}
      <div>
        <div className="mb-1 flex items-center justify-between gap-2">
          <h3 className="text-sm font-semibold">Tarefas de melhoria</h3>
          <Button asChild size="sm" variant="outline" className="h-7 gap-1.5 text-xs">
            <Link href={`/dashboard/products/${slug}/kanban`}>
              <KanbanSquare className="size-3.5" /> Quadro Scrum/Kanban
            </Link>
          </Button>
        </div>
        <p className="text-muted-foreground mb-3 text-xs">
          {tasks.length} tarefa(s). Clique no status para avançar, ou abra o quadro para arrastar por prioridade.
        </p>
        <div className="mb-3 flex max-h-[420px] flex-col gap-2 overflow-y-auto pr-1">
          {tasks.length === 0 && <p className="text-muted-foreground text-xs">Nenhuma tarefa ainda.</p>}
          {tasks.map((t) => {
            const s = STATUS[t.status] ?? STATUS.pendente;
            return (
              <div key={t.id} className="rounded-md border bg-card p-2.5">
                <div className="flex items-center gap-2">
                  <button onClick={() => cycleStatus(t)} title="Avançar status">
                    <Badge variant={s.variant} className="cursor-pointer text-[10px]">
                      {t.status === "concluida" && <Check className="mr-1 size-3" />}
                      {s.label}
                    </Badge>
                  </button>
                  <span className={`text-sm font-medium ${t.status === "concluida" ? "text-muted-foreground line-through" : ""}`}>
                    {t.title}
                  </span>
                  <span className="text-muted-foreground ml-auto text-[10px] uppercase">{PRIORITY[t.priority]}</span>
                  <Button size="icon" variant="ghost" className="size-7" onClick={() => delTask(t.id)}>
                    <Trash2 className="text-destructive size-3.5" />
                  </Button>
                </div>
                {t.detail && <p className="text-muted-foreground mt-1 pl-1 text-xs">{t.detail}</p>}
              </div>
            );
          })}
        </div>
        <div className="flex flex-col gap-2 rounded-lg border p-3">
          <div className="flex flex-col gap-1">
            <Label className="text-[11px]">Título</Label>
            <Input className="h-8 text-xs" value={tt} onChange={(e) => setTt(e.target.value)} placeholder="Adicionar onboarding guiado" />
          </div>
          <div className="flex flex-col gap-1">
            <Label className="text-[11px]">Detalhe (opcional)</Label>
            <Textarea className="text-xs" rows={2} value={td} onChange={(e) => setTd(e.target.value)} />
          </div>
          <div className="flex items-end gap-2">
            <div className="flex flex-1 flex-col gap-1">
              <Label className="text-[11px]">Prioridade</Label>
              <NativeSelect className="h-8 text-xs" value={tprio} onChange={(e) => setTprio(e.target.value)}>
                <option value="baixa">Baixa</option>
                <option value="media">Média</option>
                <option value="alta">Alta</option>
              </NativeSelect>
            </div>
            <Button size="sm" onClick={addTask}>
              <Plus className="size-4" /> Adicionar
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
