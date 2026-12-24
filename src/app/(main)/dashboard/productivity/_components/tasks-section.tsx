"use client";

import * as React from "react";

import { Calendar1, Loader2, Plus, Trash2 } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { createClient } from "@/lib/supabase/client";

type Task = {
  id: string;
  title: string;
  tag: string | null;
  time_label: string | null;
  done: boolean;
  created_at: string;
};

export function TasksSection() {
  const supabase = React.useMemo(() => createClient(), []);
  const [items, setItems] = React.useState<Task[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [adding, setAdding] = React.useState(false);
  const [title, setTitle] = React.useState("");
  const [tag, setTag] = React.useState("Work");

  React.useEffect(() => {
    supabase
      .from("productivity_tasks")
      .select("id,title,tag,time_label,done,created_at")
      .order("done", { ascending: true })
      .order("created_at", { ascending: false })
      .then(({ data }) => {
        setItems((data as Task[]) ?? []);
        setLoading(false);
      });
  }, [supabase]);

  async function create() {
    if (!title.trim()) return;
    const time = new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
    const { data } = await supabase
      .from("productivity_tasks")
      .insert({ title: title.trim(), tag, time_label: time, done: false })
      .select("id,title,tag,time_label,done,created_at")
      .single();
    if (data) setItems((c) => [data as Task, ...c]);
    setTitle("");
    setAdding(false);
  }

  async function toggle(task: Task, checked: boolean) {
    setItems((c) => c.map((t) => (t.id === task.id ? { ...t, done: checked } : t)));
    await supabase.from("productivity_tasks").update({ done: checked }).eq("id", task.id);
  }

  async function remove(task: Task) {
    setItems((c) => c.filter((t) => t.id !== task.id));
    await supabase.from("productivity_tasks").delete().eq("id", task.id);
  }

  return (
    <section className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-xl tracking-tight">Tasks</h2>
        <div className="flex items-center gap-2">
          <Select defaultValue="today">
            <SelectTrigger className="w-30">
              <SelectValue placeholder="Today" />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectItem value="today">Today</SelectItem>
                <SelectItem value="tomorrow">Tomorrow</SelectItem>
                <SelectItem value="this-week">This Week</SelectItem>
              </SelectGroup>
            </SelectContent>
          </Select>
          <Button onClick={() => setAdding((v) => !v)}>
            <Plus data-icon="inline-start" />
            New Task
          </Button>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border bg-background shadow-xs">
        {adding && (
          <div className="bg-muted/40 flex flex-col gap-2 border-b p-4 sm:flex-row sm:items-center">
            <Input
              autoFocus
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && create()}
              placeholder="Task title…"
              className="flex-1"
            />
            <Select value={tag} onValueChange={setTag}>
              <SelectTrigger className="sm:w-36">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {["Work", "Design", "Admin", "Content", "Planning"].map((t) => (
                  <SelectItem key={t} value={t}>
                    {t}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button onClick={create}>Add</Button>
          </div>
        )}

        <div className="divide-y">
          {loading && (
            <div className="text-muted-foreground flex items-center justify-center gap-2 p-8 text-sm">
              <Loader2 className="size-4 animate-spin" /> Loading…
            </div>
          )}
          {!loading && items.length === 0 && !adding && (
            <div className="text-muted-foreground p-8 text-center text-sm">No tasks yet. Click “New Task”.</div>
          )}
          {items.map((task) => (
            <div key={task.id} className="group flex items-center gap-2 p-4">
              <Checkbox
                checked={task.done}
                aria-label={task.title}
                onCheckedChange={(checked) => toggle(task, checked === true)}
              />
              <div className="min-w-0 flex-1">
                <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                  <div className="flex min-w-0 flex-col gap-2 lg:flex-row lg:items-center lg:gap-4">
                    <span className={`truncate text-sm ${task.done ? "text-muted-foreground line-through" : ""}`}>
                      {task.title}
                    </span>
                    {task.tag && (
                      <Badge variant="outline" className="px-3 py-1 font-normal">
                        {task.tag}
                      </Badge>
                    )}
                  </div>
                  <div className="text-muted-foreground flex shrink-0 items-center gap-3 text-sm">
                    {task.time_label && <span>{task.time_label}</span>}
                    <Calendar1 className="size-4" />
                    <button
                      onClick={() => remove(task)}
                      className="hover:text-destructive opacity-0 transition-opacity group-hover:opacity-100"
                      aria-label="Delete task"
                    >
                      <Trash2 className="size-4" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
