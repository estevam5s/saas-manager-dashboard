"use client";

import { useState } from "react";

import { useRouter } from "next/navigation";

import { ArrowLeft, ArrowRight, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Input } from "@/components/ui/input";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

type Task = { id: string; title: string; description?: string | null; status: string };
const COLUNAS = [
  { k: "todo", nome: "A fazer", cor: "var(--bt-cor2)" },
  { k: "doing", nome: "Em andamento", cor: "var(--bt-c4)" },
  { k: "done", nome: "Concluído", cor: "var(--bt-cor)" },
];

export function KanbanBoard({ initial }: { initial: Task[] }) {
  const router = useRouter();
  const supabase = createClient();
  const [tarefas, setTarefas] = useState<Task[]>(initial);
  const [arrasta, setArrasta] = useState<string | null>(null);
  const [sobre, setSobre] = useState<string | null>(null);
  const [nova, setNova] = useState<{ coluna: string; titulo: string } | null>(null);

  async function criar() {
    const titulo = nova?.titulo.trim();
    const status = nova?.coluna;
    setNova(null);
    if (!titulo || !status) return;
    const { data, error } = await supabase
      .from("kanban_tasks")
      .insert({ title: titulo, status })
      .select("id,title,description,status")
      .single();
    if (error) toast.error("O cartão não foi criado", { description: error.message });
    else setTarefas((t) => [...t, data as Task]);
  }
  async function mover(id: string, status: string) {
    const antes = tarefas;
    if (antes.find((t) => t.id === id)?.status === status) return;
    setTarefas((t) => t.map((x) => (x.id === id ? { ...x, status } : x)));
    const { error } = await supabase.from("kanban_tasks").update({ status }).eq("id", id);
    if (error) {
      setTarefas(antes);
      toast.error("O cartão não foi movido", { description: error.message });
      router.refresh();
    }
  }
  async function apagar(id: string) {
    const antes = tarefas;
    setTarefas((t) => t.filter((x) => x.id !== id));
    const { error } = await supabase.from("kanban_tasks").delete().eq("id", id);
    if (error) {
      setTarefas(antes);
      toast.error("O cartão não foi apagado", { description: error.message });
    }
  }
  const botao =
    "grid size-8 place-items-center rounded-lg text-muted-foreground outline-hidden hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-30";

  return (
    <div className="grid gap-3 md:grid-cols-3">
      {COLUNAS.map((c, i) => {
        const lista = tarefas.filter((t) => t.status === c.k);
        return (
          // biome-ignore lint/a11y/noStaticElementInteractions: soltar com o mouse; o teclado usa as setas de cada cartão
          <div
            key={c.k}
            onDragOver={(e) => {
              e.preventDefault();
              setSobre(c.k);
            }}
            onDragLeave={() => setSobre(null)}
            onDrop={() => {
              if (arrasta) void mover(arrasta, c.k);
              setArrasta(null);
              setSobre(null);
            }}
            className={cn(
              "flex min-h-56 flex-col gap-2 rounded-[20px] bg-muted/50 p-3 transition-shadow",
              sobre === c.k && "ring-2 ring-ring",
            )}
          >
            <div className="flex items-center gap-2 px-1">
              <span className="size-2.5 rounded-full" style={{ background: c.cor }} aria-hidden />
              <h3 className="font-medium text-sm">{c.nome}</h3>
              <span className="font-mono text-[12px] text-muted-foreground tabular-nums">{lista.length}</span>
              <button
                type="button"
                className={cn(botao, "ml-auto")}
                aria-label={`Novo cartão em ${c.nome}`}
                onClick={() => setNova({ coluna: c.k, titulo: "" })}
              >
                <Plus className="size-4" />
              </button>
            </div>
            {nova?.coluna === c.k && (
              <Input
                autoFocus
                aria-label="Título do cartão"
                value={nova.titulo}
                onChange={(e) => setNova({ coluna: c.k, titulo: e.target.value })}
                onBlur={criar}
                onKeyDown={(e) => {
                  if (e.key === "Enter") e.currentTarget.blur();
                  if (e.key === "Escape") setNova(null);
                }}
                placeholder="Título, e Enter para guardar"
              />
            )}
            {lista.map((t) => (
              <article
                key={t.id}
                draggable
                onDragStart={() => setArrasta(t.id)}
                onDragEnd={() => setArrasta(null)}
                className={cn(
                  "cursor-grab rounded-[14px] border bg-card p-3 transition-opacity active:cursor-grabbing",
                  arrasta === t.id && "opacity-50",
                )}
              >
                <p className="break-words text-sm">{t.title}</p>
                {t.description && <p className="mt-1 text-[13px] text-muted-foreground">{t.description}</p>}
                <div className="mt-1 -mb-1 flex">
                  <button
                    type="button"
                    className={botao}
                    disabled={i === 0}
                    aria-label={`Voltar ${t.title}`}
                    onClick={() => mover(t.id, COLUNAS[i - 1].k)}
                  >
                    <ArrowLeft className="size-4" />
                  </button>
                  <button
                    type="button"
                    className={botao}
                    disabled={i === 2}
                    aria-label={`Avançar ${t.title}`}
                    onClick={() => mover(t.id, COLUNAS[i + 1].k)}
                  >
                    <ArrowRight className="size-4" />
                  </button>
                  <button
                    type="button"
                    className={cn(botao, "ml-auto hover:text-destructive")}
                    aria-label={`Apagar ${t.title}`}
                    onClick={() => apagar(t.id)}
                  >
                    <Trash2 className="size-4" />
                  </button>
                </div>
              </article>
            ))}
            {!lista.length && nova?.coluna !== c.k && (
              <p className="py-6 text-center text-[13px] text-muted-foreground">Nenhum cartão aqui.</p>
            )}
          </div>
        );
      })}
    </div>
  );
}
