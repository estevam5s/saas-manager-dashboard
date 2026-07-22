"use client";

import * as React from "react";

import { ChevronLeft, ChevronRight, Loader2, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";

type Ev = { id: number; title: string; date: string; color: string };
const WD = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
const COLORS: Record<string, string> = {
  primary: "bg-primary text-primary-foreground",
  blue: "bg-blue-500 text-white",
  amber: "bg-amber-500 text-white",
  rose: "bg-rose-500 text-white",
  emerald: "bg-emerald-500 text-white",
};

export function CalendarBoard() {
  const [ref, setRef] = React.useState(new Date());
  const [events, setEvents] = React.useState<Ev[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [open, setOpen] = React.useState(false);
  const [form, setForm] = React.useState({ title: "", date: "", color: "primary" });
  const [saving, setSaving] = React.useState(false);

  const load = React.useCallback(async () => {
    setLoading(true);
    const r = await fetch("/api/calendar").then((x) => x.json()).catch(() => ({ events: [] }));
    setEvents(r.events ?? []);
    setLoading(false);
  }, []);
  React.useEffect(() => { load(); }, [load]);

  const y = ref.getFullYear(), mo = ref.getMonth();
  const firstDow = new Date(y, mo, 1).getDay();
  const daysIn = new Date(y, mo + 1, 0).getDate();
  const cells: (number | null)[] = [...Array(firstDow).fill(null), ...Array.from({ length: daysIn }, (_, i) => i + 1)];
  const iso = (d: number) => `${y}-${String(mo + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
  const today = new Date().toISOString().slice(0, 10);

  function openNew(date?: string) { setForm({ title: "", date: date || today, color: "primary" }); setOpen(true); }

  async function save() {
    if (!form.title || !form.date) { toast.error("Informe título e data."); return; }
    setSaving(true);
    const r = await fetch("/api/calendar", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) }).then((x) => x.json());
    setSaving(false);
    if (r.error) { toast.error("Erro ao salvar", { description: r.error }); return; }
    toast.success("Evento criado"); setOpen(false); load();
  }
  async function remove(id: number) {
    await fetch("/api/calendar", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id }) });
    setEvents((e) => e.filter((x) => x.id !== id));
    toast.success("Evento removido");
  }

  const field = "w-full";
  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <CardTitle>Agenda interativa</CardTitle>
            <CardDescription>Crie e gerencie seus próprios eventos. Clique num dia para adicionar.</CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="icon" onClick={() => setRef(new Date(y, mo - 1, 1))}><ChevronLeft className="size-4" /></Button>
            <span className="min-w-[150px] text-center text-sm font-medium capitalize">{ref.toLocaleDateString("pt-BR", { month: "long", year: "numeric" })}</span>
            <Button variant="outline" size="icon" onClick={() => setRef(new Date(y, mo + 1, 1))}><ChevronRight className="size-4" /></Button>
            <Button onClick={() => openNew()}><Plus className="size-4" /> Novo evento</Button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="flex justify-center py-10"><Loader2 className="text-muted-foreground size-6 animate-spin" /></div>
        ) : (
          <div className="grid grid-cols-7 gap-1">
            {WD.map((d) => <div key={d} className="text-muted-foreground py-2 text-center text-xs font-semibold">{d}</div>)}
            {cells.map((d, i) => {
              if (d === null) return <div key={i} />;
              const dayEvents = events.filter((e) => e.date === iso(d));
              const isToday = iso(d) === today;
              return (
                <button key={i} onClick={() => openNew(iso(d))} className={`min-h-[84px] rounded-lg border p-1 text-left align-top transition-colors hover:bg-accent ${isToday ? "border-primary bg-primary/5" : ""}`}>
                  <div className={`text-xs font-semibold ${isToday ? "text-primary" : "text-muted-foreground"}`}>{d}</div>
                  <div className="mt-1 space-y-0.5">
                    {dayEvents.slice(0, 3).map((e) => (
                      <div key={e.id} className={`group flex items-center justify-between gap-1 rounded px-1 text-[10px] ${COLORS[e.color] || COLORS.primary}`}>
                        <span className="truncate">{e.title}</span>
                        <span role="button" onClick={(ev) => { ev.stopPropagation(); remove(e.id); }} className="opacity-0 group-hover:opacity-100"><Trash2 className="size-3" /></span>
                      </div>
                    ))}
                    {dayEvents.length > 3 && <div className="text-muted-foreground text-[10px]">+{dayEvents.length - 3}</div>}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </CardContent>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Novo evento</DialogTitle></DialogHeader>
          <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-1.5"><Label className="text-xs">Título</Label><Input className={field} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Reunião, lançamento…" /></div>
            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5"><Label className="text-xs">Data</Label><Input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></div>
              <div className="flex flex-col gap-1.5"><Label className="text-xs">Cor</Label>
                <NativeSelect value={form.color} onChange={(e) => setForm({ ...form, color: e.target.value })}>
                  <option value="primary">Verde</option><option value="blue">Azul</option><option value="amber">Âmbar</option><option value="rose">Rosa</option><option value="emerald">Esmeralda</option>
                </NativeSelect>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)} disabled={saving}>Cancelar</Button>
            <Button onClick={save} disabled={saving}>{saving && <Loader2 className="size-4 animate-spin" />} Criar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
