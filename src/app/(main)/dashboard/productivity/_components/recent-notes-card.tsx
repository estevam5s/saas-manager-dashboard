"use client";

import * as React from "react";

import { format } from "date-fns";
import { BookOpen, FileText, Plus, Trash2, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

type Note = { id: string; title: string; date: string };
const KEY = "saastra_notes";

const seed: Note[] = [
  { id: "1", title: "Princípios de design que escalam", date: format(new Date(), "dd MMM") },
  { id: "2", title: `Ideias de conteúdo – ${format(new Date(), "MMMM")}`, date: format(new Date(), "dd MMM") },
];

// Notas funcionais (persistidas em localStorage): adicionar, listar e remover.
export function RecentNotesCard() {
  const [notes, setNotes] = React.useState<Note[]>([]);
  const [adding, setAdding] = React.useState(false);
  const [title, setTitle] = React.useState("");

  React.useEffect(() => {
    try { const s = localStorage.getItem(KEY); setNotes(s ? JSON.parse(s) : seed); } catch { setNotes(seed); }
  }, []);
  const persist = (n: Note[]) => { setNotes(n); try { localStorage.setItem(KEY, JSON.stringify(n)); } catch {} };

  function add() {
    if (!title.trim()) return;
    persist([{ id: Date.now().toString(), title: title.trim(), date: format(new Date(), "dd MMM") }, ...notes]);
    setTitle(""); setAdding(false);
  }
  function remove(id: string) { persist(notes.filter((n) => n.id !== id)); }

  return (
    <Card className="shadow-xs">
      <CardHeader>
        <CardTitle>Notas recentes</CardTitle>
        <CardAction>
          <Button variant="ghost" size="sm" className="text-muted-foreground" onClick={() => setAdding((v) => !v)}>
            {adding ? <X className="size-4" /> : <Plus className="size-4" />}
          </Button>
        </CardAction>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {adding && (
          <div className="flex gap-2">
            <Input autoFocus value={title} onChange={(e) => setTitle(e.target.value)} onKeyDown={(e) => e.key === "Enter" && add()} placeholder="Nova nota…" className="h-8" />
            <Button size="sm" className="h-8" onClick={add}>Salvar</Button>
          </div>
        )}
        {notes.length === 0 && <p className="text-muted-foreground text-sm">Nenhuma nota ainda.</p>}
        {notes.map((note) => (
          <div key={note.id} className="group flex items-start gap-3">
            {/Books|Livros/.test(note.title) ? <BookOpen className="text-muted-foreground size-5" /> : <FileText className="text-muted-foreground size-5" />}
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-medium leading-none">{note.title}</div>
              <div className="text-muted-foreground text-xs">{note.date}</div>
            </div>
            <button onClick={() => remove(note.id)} className="text-muted-foreground hover:text-destructive opacity-0 transition-opacity group-hover:opacity-100"><Trash2 className="size-4" /></button>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
