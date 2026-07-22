"use client";

import * as React from "react";

import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Loader2, Plus, Trash2 } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { createClient } from "@/lib/supabase/client";

type Course = {
  id: string;
  title: string;
  description: string | null;
  category: string | null;
  progress: number;
};

function statusOf(p: number) {
  if (p >= 100) return { label: "Concluído", bar: "bg-green-600 dark:bg-green-400", badge: "border-green-600/50 bg-green-50 text-green-600 dark:border-green-800/50 dark:bg-green-500/10 dark:text-green-400" };
  if (p > 0) return { label: "Em andamento", bar: "bg-yellow-500 dark:bg-yellow-400", badge: "border-yellow-600/50 bg-yellow-50 text-yellow-700 dark:border-yellow-800/50 dark:bg-yellow-500/10 dark:text-yellow-300" };
  return { label: "Não iniciado", bar: "bg-muted-foreground/40", badge: "border-border bg-muted text-muted-foreground" };
}

export function ClassSchedule() {
  const supabase = React.useMemo(() => createClient(), []);
  const today = format(new Date(), "EEEE, d 'de' MMMM", { locale: ptBR });
  const [items, setItems] = React.useState<Course[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [adding, setAdding] = React.useState(false);
  const [title, setTitle] = React.useState("");
  const [category, setCategory] = React.useState("");

  React.useEffect(() => {
    supabase
      .from("academy_courses")
      .select("id,title,description,category,progress")
      .order("created_at", { ascending: false })
      .then(({ data }) => {
        setItems((data as Course[]) ?? []);
        setLoading(false);
      });
  }, [supabase]);

  async function create() {
    if (!title.trim()) return;
    const { data } = await supabase
      .from("academy_courses")
      .insert({ title: title.trim(), category: category.trim() || "Geral", progress: 0 })
      .select("id,title,description,category,progress")
      .single();
    if (data) setItems((c) => [data as Course, ...c]);
    setTitle("");
    setCategory("");
    setAdding(false);
  }

  async function bump(course: Course) {
    const next = course.progress >= 100 ? 0 : Math.min(100, course.progress + 25);
    setItems((c) => c.map((x) => (x.id === course.id ? { ...x, progress: next } : x)));
    await supabase.from("academy_courses").update({ progress: next }).eq("id", course.id);
  }

  async function remove(course: Course) {
    setItems((c) => c.filter((x) => x.id !== course.id));
    await supabase.from("academy_courses").delete().eq("id", course.id);
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm">Cursos & Treinamentos</CardTitle>
        <CardAction>
          <Button size="sm" variant="ghost" className="h-7 gap-1 text-xs" onClick={() => setAdding((v) => !v)}>
            <Plus className="size-4" /> Adicionar
          </Button>
        </CardAction>
      </CardHeader>
      <CardContent className="flex flex-col gap-0">
        {adding && (
          <div className="bg-muted/40 mb-2 flex flex-col gap-2 rounded-md border p-3 sm:flex-row">
            <Input autoFocus value={title} onChange={(e) => setTitle(e.target.value)} onKeyDown={(e) => e.key === "Enter" && create()} placeholder="Título do curso…" className="flex-1" />
            <Input value={category} onChange={(e) => setCategory(e.target.value)} placeholder="Categoria" className="sm:w-32" />
            <Button onClick={create}>Salvar</Button>
          </div>
        )}

        {loading && (
          <div className="text-muted-foreground flex items-center justify-center gap-2 py-8 text-sm">
            <Loader2 className="size-4 animate-spin" /> Carregando…
          </div>
        )}
        {!loading && items.length === 0 && !adding && (
          <div className="text-muted-foreground py-8 text-center text-sm">Nenhum curso ainda. Clique em “Adicionar”.</div>
        )}

        <div className="flex flex-col divide-y divide-border">
          {items.map((course) => {
            const st = statusOf(course.progress);
            return (
              <div key={course.id} className="group grid grid-cols-1 gap-3 bg-card py-3 transition-colors hover:bg-muted/30 sm:grid-cols-[10rem_1fr_auto] sm:items-center">
                <div className="flex gap-2">
                  <div className={`w-1 shrink-0 rounded-md ${st.bar}`} />
                  <div className="text-nowrap text-xs">
                    <div className="text-foreground font-medium">{course.progress}%</div>
                    <div className="text-muted-foreground">{today}</div>
                  </div>
                </div>
                <div className="flex min-w-0 flex-col gap-1">
                  <div className="text-foreground truncate text-sm font-medium leading-none">{course.title}</div>
                  <div className="text-muted-foreground truncate text-xs leading-none">{course.category ?? "Geral"}</div>
                </div>
                <div className="flex items-center gap-2">
                  <button onClick={() => bump(course)} title="Avançar progresso">
                    <Badge variant="secondary" className={`shrink-0 cursor-pointer rounded-md px-2.5 py-1 text-[10px] font-medium ${st.badge}`}>
                      {st.label}
                    </Badge>
                  </button>
                  <button onClick={() => remove(course)} className="text-muted-foreground hover:text-destructive opacity-0 transition-opacity group-hover:opacity-100" aria-label="Remover">
                    <Trash2 className="size-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
