"use client";

import { useEffect, useState } from "react";

import { GripVertical, Loader2, Plus, Trash2, Check } from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

type Task = {
  id: string;
  title: string;
  detail: string | null;
  status: string;
  priority: string;
  sort_order: number;
  created_at?: string;
  updated_at?: string;
};

// Colunas do fluxo Scrum/Kanban (status). Ordem = fluxo de trabalho.
const COLUMNS: { key: string; label: string; accent: string; ring: string }[] = [
  { key: "backlog", label: "Backlog", accent: "bg-slate-400", ring: "ring-slate-400/30" },
  { key: "todo", label: "A Fazer", accent: "bg-sky-500", ring: "ring-sky-500/30" },
  { key: "in_progress", label: "Em Progresso", accent: "bg-amber-500", ring: "ring-amber-500/30" },
  { key: "code_review", label: "Code Review", accent: "bg-violet-500", ring: "ring-violet-500/30" },
  { key: "review", label: "Review", accent: "bg-fuchsia-500", ring: "ring-fuchsia-500/30" },
  { key: "testing", label: "Testing", accent: "bg-cyan-500", ring: "ring-cyan-500/30" },
  { key: "done", label: "Concluído", accent: "bg-emerald-500", ring: "ring-emerald-500/30" },
];

const PRIORITY: Record<string, { label: string; dot: string; badge: string }> = {
  alta: { label: "Alta", dot: "bg-red-500", badge: "border-red-500/40 text-red-500" },
  media: { label: "Média", dot: "bg-amber-500", badge: "border-amber-500/40 text-amber-500" },
  baixa: { label: "Baixa", dot: "bg-emerald-500", badge: "border-emerald-500/40 text-emerald-500" },
};

// Significados exibidos na legenda (gestão de projetos)
const COL_MEANING: Record<string, string> = {
  backlog: "reservatório de ideias e tarefas ainda não priorizadas para uma sprint.",
  todo: "priorizadas e prontas para começar (topo da fila da sprint).",
  in_progress: "em desenvolvimento ativo por alguém (respeite o limite de WIP).",
  code_review: "código submetido, aguardando revisão por par (pull request).",
  review: "revisão funcional/QA de negócio antes de testar.",
  testing: "em testes (unitário/E2E/manual) para validar a entrega.",
  done: "concluída conforme a Definition of Done (entregue).",
};
const PRIO_MEANING: Record<string, string> = {
  alta: "urgente/bloqueante — deve ser puxada primeiro.",
  media: "importante, no fluxo normal da sprint.",
  baixa: "pode esperar; entra quando houver capacidade.",
};
const GLOSSARY: { t: string; d: string }[] = [
  { t: "Sprint", d: "ciclo de trabalho de duração fixa (1–4 semanas) com um objetivo." },
  { t: "WIP (Work in Progress)", d: "limite de itens simultâneos por coluna para evitar sobrecarga e gargalos." },
  { t: "Backlog", d: "lista priorizada de tudo que pode ser feito no produto." },
  { t: "Definition of Done", d: "critérios que uma tarefa deve cumprir para ser considerada concluída." },
  { t: "Lead time", d: "tempo do backlog até o done; mede a velocidade de entrega." },
  { t: "Blocker", d: "impedimento que trava o avanço de uma tarefa (marque como Alta)." },
];

export function KanbanBoard({ productId }: { productId: string }) {
  const supabase = createClient();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [dragId, setDragId] = useState<string | null>(null);
  const [overCol, setOverCol] = useState<string | null>(null);
  const [overTaskId, setOverTaskId] = useState<string | null>(null);
  const [open, setOpen] = useState<Task | null>(null);
  const [creating, setCreating] = useState(false);
  const [draft, setDraft] = useState<Record<string, string>>({});

  async function load() {
    setLoading(true);
    const { data } = await supabase.from("saas_tasks").select("*").eq("product_id", productId).order("sort_order");
    setTasks((data as Task[]) ?? []);
    setLoading(false);
  }
  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [productId]);

  function colItems(key: string) {
    return tasks.filter((t) => (t.status || "backlog") === key).sort((a, b) => a.sort_order - b.sort_order);
  }

  // Move a tarefa arrastada para a coluna `col`, inserindo antes de `beforeId` (ou no fim).
  async function drop(col: string, beforeId: string | null) {
    const id = dragId;
    setOverCol(null);
    setOverTaskId(null);
    setDragId(null);
    if (!id) return;
    const moving = tasks.find((t) => t.id === id);
    if (!moving) return;

    const target = colItems(col).filter((t) => t.id !== id);
    const idx = beforeId ? target.findIndex((t) => t.id === beforeId) : target.length;
    const insertAt = idx < 0 ? target.length : idx;
    const ordered = [...target.slice(0, insertAt), { ...moving, status: col }, ...target.slice(insertAt)];

    // reatribui sort_order sequencial (passo 10) na coluna alvo
    const updates = ordered.map((t, i) => ({ id: t.id, sort_order: (i + 1) * 10, status: col }));
    setTasks((arr) =>
      arr.map((t) => {
        const u = updates.find((x) => x.id === t.id);
        return u ? { ...t, status: col, sort_order: u.sort_order } : t;
      }),
    );
    const results = await Promise.all(
      updates.map((u) =>
        supabase
          .from("saas_tasks")
          .update({ status: u.status, sort_order: u.sort_order, updated_at: new Date().toISOString() })
          .eq("id", u.id),
      ),
    );
    if (results.some((r) => r.error)) {
      toast.error("Não foi possível salvar a posição");
      load();
    }
  }

  async function saveDetail(patch: Partial<Task>) {
    if (!open) return;
    const { error } = await supabase
      .from("saas_tasks")
      .update({ ...patch, updated_at: new Date().toISOString() })
      .eq("id", open.id);
    if (error) return toast.error("Erro ao salvar", { description: error.message });
    setTasks((arr) => arr.map((t) => (t.id === open.id ? { ...t, ...patch } : t)));
    setOpen((o) => (o ? { ...o, ...patch } : o));
    toast.success("Tarefa atualizada");
  }

  async function addTask(col: string, title?: string, openAfter = true) {
    setCreating(true);
    const order = (colItems(col).length + 1) * 10;
    const { data, error } = await supabase
      .from("saas_tasks")
      .insert({ product_id: productId, title: (title && title.trim()) || "Nova tarefa", detail: "", status: col, priority: "media", sort_order: order })
      .select()
      .single();
    setCreating(false);
    if (error) return toast.error("Erro ao criar", { description: error.message });
    setTasks((arr) => [...arr, data as Task]);
    if (openAfter) setOpen(data as Task);
  }

  async function del(id: string) {
    await supabase.from("saas_tasks").delete().eq("id", id);
    setTasks((arr) => arr.filter((t) => t.id !== id));
    setOpen(null);
    toast.success("Tarefa removida");
  }

  if (loading) {
    return (
      <div className="text-muted-foreground flex items-center gap-2 py-10 text-sm">
        <Loader2 className="size-4 animate-spin" /> Carregando tarefas…
      </div>
    );
  }

  return (
    <>
      <div className="flex min-h-0 flex-1 gap-3 overflow-x-auto pb-2">
        {COLUMNS.map((col) => {
          const items = colItems(col.key);
          return (
            <div
              key={col.key}
              onDragOver={(e) => {
                e.preventDefault();
                setOverCol(col.key);
              }}
              onDragLeave={() => setOverCol((o) => (o === col.key ? null : o))}
              onDrop={() => drop(col.key, overTaskId)}
              className={cn(
                "bg-muted/40 flex max-h-[calc(100vh-14rem)] w-[280px] shrink-0 flex-col rounded-xl border transition-shadow",
                overCol === col.key && `ring-2 ${col.ring}`,
              )}
            >
              <div className="flex items-center justify-between border-b px-3 py-2.5">
                <span className="flex items-center gap-2 text-sm font-semibold">
                  <span className={cn("size-2.5 rounded-full", col.accent)} /> {col.label}
                </span>
                <div className="flex items-center gap-1">
                  <Badge variant="secondary" className="text-[10px]">
                    {items.length}
                  </Badge>
                  <Button size="icon" variant="ghost" className="size-6" onClick={() => addTask(col.key)} disabled={creating}>
                    <Plus className="size-3.5" />
                  </Button>
                </div>
              </div>
              <div className="flex flex-1 flex-col gap-2 overflow-y-auto p-2">
                {items.length === 0 && <p className="text-muted-foreground/60 py-6 text-center text-xs">Solte tarefas aqui</p>}
                {items.map((t) => {
                  const pr = PRIORITY[t.priority] ?? PRIORITY.media;
                  return (
                    <div
                      key={t.id}
                      draggable
                      onDragStart={() => setDragId(t.id)}
                      onDragEnd={() => {
                        setDragId(null);
                        setOverCol(null);
                        setOverTaskId(null);
                      }}
                      onDragOver={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        setOverCol(col.key);
                        setOverTaskId(t.id);
                      }}
                      onClick={() => setOpen(t)}
                      className={cn(
                        "bg-card group cursor-pointer rounded-lg border p-2.5 shadow-sm transition-all hover:border-primary/40",
                        dragId === t.id && "opacity-40",
                        overTaskId === t.id && overCol === col.key && "border-primary border-t-2",
                      )}
                    >
                      <div className="flex items-start gap-1.5">
                        <GripVertical className="text-muted-foreground/40 mt-0.5 size-3.5 shrink-0 cursor-grab active:cursor-grabbing" />
                        <div className="min-w-0 flex-1">
                          <p className={cn("text-sm leading-snug font-medium", col.key === "done" && "text-muted-foreground line-through")}>
                            {t.title}
                          </p>
                          {t.detail && <p className="text-muted-foreground mt-1 line-clamp-2 text-[11px]">{t.detail}</p>}
                          <div className="mt-1.5 flex items-center gap-1.5">
                            <span className={cn("inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[9px]", pr.badge)}>
                              <span className={cn("size-1.5 rounded-full", pr.dot)} /> {pr.label}
                            </span>
                            {col.key === "done" && <Check className="size-3 text-emerald-500" />}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
              {/* Adicionar tarefa inline (digite o título + Enter) */}
              <div className="border-t p-2">
                <Input
                  value={draft[col.key] ?? ""}
                  onChange={(e) => setDraft((d) => ({ ...d, [col.key]: e.target.value }))}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && (draft[col.key] ?? "").trim()) {
                      addTask(col.key, draft[col.key], false);
                      setDraft((d) => ({ ...d, [col.key]: "" }));
                    }
                  }}
                  placeholder="+ Adicionar tarefa…"
                  className="h-8 border-dashed text-xs"
                  disabled={creating}
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* Legenda — significados da área de gestão de projetos (Scrum/Kanban) */}
      <div className="mt-4 rounded-xl border bg-muted/20 p-4">
        <p className="mb-3 text-sm font-semibold">Legenda — gestão de projetos (Scrum / Kanban)</p>
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <p className="text-muted-foreground mb-1.5 text-[11px] font-semibold uppercase">Colunas (fluxo de trabalho)</p>
            <ul className="flex flex-col gap-1 text-xs">
              {COLUMNS.map((c) => (
                <li key={c.key} className="flex items-start gap-2">
                  <span className={cn("mt-1 size-2.5 shrink-0 rounded-full", c.accent)} />
                  <span><b>{c.label}</b> — {COL_MEANING[c.key]}</span>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="text-muted-foreground mb-1.5 text-[11px] font-semibold uppercase">Prioridades</p>
            <ul className="mb-3 flex flex-col gap-1 text-xs">
              {Object.entries(PRIORITY).map(([k, v]) => (
                <li key={k} className="flex items-center gap-2">
                  <span className={cn("size-2.5 rounded-full", v.dot)} /> <b>{v.label}</b> — {PRIO_MEANING[k]}
                </li>
              ))}
            </ul>
            <p className="text-muted-foreground mb-1.5 text-[11px] font-semibold uppercase">Conceitos-chave</p>
            <ul className="flex flex-col gap-1 text-xs">
              {GLOSSARY.map((g) => (
                <li key={g.t}><b>{g.t}</b> — {g.d}</li>
              ))}
            </ul>
          </div>
        </div>
        <p className="text-muted-foreground mt-3 text-[11px]">
          Arraste os cartões entre as colunas para mover no fluxo. Digite no campo “Adicionar tarefa” de cada coluna e pressione Enter para criar ali mesmo. Clique num cartão para editar título, descrição e prioridade.
        </p>
      </div>

      {/* Modal de detalhes */}
      <Dialog open={!!open} onOpenChange={(o) => !o && setOpen(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Detalhes da tarefa</DialogTitle>
          </DialogHeader>
          {open && (
            <div className="flex flex-col gap-3">
              <div className="flex flex-col gap-1">
                <Label className="text-[11px]">Título</Label>
                <Input
                  value={open.title}
                  onChange={(e) => setOpen({ ...open, title: e.target.value })}
                  onBlur={(e) => saveDetail({ title: e.target.value })}
                />
              </div>
              <div className="flex flex-col gap-1">
                <Label className="text-[11px]">Descrição</Label>
                <Textarea
                  rows={5}
                  value={open.detail ?? ""}
                  onChange={(e) => setOpen({ ...open, detail: e.target.value })}
                  onBlur={(e) => saveDetail({ detail: e.target.value })}
                  placeholder="Descreva a tarefa, critérios de aceite, efeitos…"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1">
                  <Label className="text-[11px]">Coluna (status)</Label>
                  <NativeSelect value={open.status} onChange={(e) => saveDetail({ status: e.target.value })}>
                    {COLUMNS.map((c) => (
                      <option key={c.key} value={c.key}>
                        {c.label}
                      </option>
                    ))}
                  </NativeSelect>
                </div>
                <div className="flex flex-col gap-1">
                  <Label className="text-[11px]">Prioridade</Label>
                  <NativeSelect value={open.priority} onChange={(e) => saveDetail({ priority: e.target.value })}>
                    <option value="alta">Alta</option>
                    <option value="media">Média</option>
                    <option value="baixa">Baixa</option>
                  </NativeSelect>
                </div>
              </div>
              <div className="text-muted-foreground flex items-center justify-between text-[11px]">
                <span>{open.updated_at ? `Atualizada ${new Date(open.updated_at).toLocaleString("pt-BR")}` : ""}</span>
                <Button size="sm" variant="ghost" className="text-destructive h-7 gap-1" onClick={() => del(open.id)}>
                  <Trash2 className="size-3.5" /> Remover
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
