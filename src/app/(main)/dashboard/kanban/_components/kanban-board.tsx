"use client";

import { useState } from "react";

import { useRouter } from "next/navigation";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { createClient } from "@/lib/supabase/client";

type Task = { id: string; title: string; description?: string; status: string };
const COLUMNS = [
  { key: "todo", label: "A fazer" },
  { key: "doing", label: "Em andamento" },
  { key: "done", label: "Concluído" },
];

export function KanbanBoard({ initial }: { initial: Task[] }) {
  const router = useRouter();
  const supabase = createClient();
  const [tasks, setTasks] = useState<Task[]>(initial);
  const [dragId, setDragId] = useState<string | null>(null);
  const [adding, setAdding] = useState<string | null>(null);
  const [newTitle, setNewTitle] = useState("");

  async function addTask(status: string) {
    if (!newTitle.trim()) {
      setAdding(null);
      return;
    }
    const title = newTitle.trim();
    setNewTitle("");
    setAdding(null);
    const { data, error } = await supabase.from("kanban_tasks").insert({ title, status }).select("id,title,description,status").single();
    if (error) {
      toast.error("Erro ao criar", { description: error.message });
      return;
    }
    setTasks((t) => [...t, data as Task]);
  }

  async function move(id: string, status: string) {
    setTasks((t) => t.map((x) => (x.id === id ? { ...x, status } : x)));
    const { error } = await supabase.from("kanban_tasks").update({ status }).eq("id", id);
    if (error) {
      toast.error("Erro ao mover", { description: error.message });
      router.refresh();
    }
  }

  async function remove(id: string) {
    setTasks((t) => t.filter((x) => x.id !== id));
    await supabase.from("kanban_tasks").delete().eq("id", id);
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="space-y-1">
        <h1 className="text-2xl tracking-tight">Kanban</h1>
        <p className="text-muted-foreground text-sm">Arraste os cards entre as colunas. Tudo salvo automaticamente.</p>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {COLUMNS.map((col) => {
          const colTasks = tasks.filter((t) => t.status === col.key);
          return (
            <div
              key={col.key}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => {
                if (dragId) move(dragId, col.key);
                setDragId(null);
              }}
              className="bg-muted/40 flex min-h-[300px] flex-col gap-3 rounded-xl border p-3"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 font-medium">
                  {col.label}
                  <Badge variant="outline">{colTasks.length}</Badge>
                </div>
                <Button size="icon" variant="ghost" className="size-7" onClick={() => { setAdding(col.key); setNewTitle(""); }}>
                  <Plus className="size-4" />
                </Button>
              </div>

              {adding === col.key && (
                <Input
                  autoFocus
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  onBlur={() => addTask(col.key)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") addTask(col.key);
                    if (e.key === "Escape") setAdding(null);
                  }}
                  placeholder="Novo card… (Enter)"
                />
              )}

              {colTasks.map((t) => (
                <div
                  key={t.id}
                  draggable
                  onDragStart={() => setDragId(t.id)}
                  className="group bg-background flex cursor-grab items-start justify-between gap-2 rounded-lg border p-3 shadow-sm active:cursor-grabbing"
                >
                  <div className="text-sm">{t.title}</div>
                  <button onClick={() => remove(t.id)} className="text-muted-foreground hover:text-destructive opacity-0 transition-opacity group-hover:opacity-100">
                    <Trash2 className="size-4" />
                  </button>
                </div>
              ))}

              {colTasks.length === 0 && adding !== col.key && (
                <p className="text-muted-foreground py-6 text-center text-xs">Sem cards. Arraste ou clique em +.</p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
