"use client";

import { useEffect, useRef, useState } from "react";
import { Activity, Zap, Server, AlertTriangle, CheckCircle2, Pause, Play } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

type Sample = { t: number; ms: number; ok: boolean; status: number };

export function RealtimeMonitor({ url }: { url: string | null }) {
  const [samples, setSamples] = useState<Sample[]>([]);
  const [backend, setBackend] = useState<"suportado" | "indisponível" | "—">("—");
  const [running, setRunning] = useState(true);
  const [reqCount, setReqCount] = useState(0);
  const [apiNote, setApiNote] = useState<string>("");
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  async function tick() {
    if (!url) return;
    try {
      const r = await fetch(`/api/products/health?url=${encodeURIComponent(url)}`, { cache: "no-store" });
      const d = await r.json();
      setReqCount((c) => c + 1);
      setBackend(d.backend ?? "—");
      setApiNote(d.api?.note ? `${d.api.note}: ${d.api.status}` : `api: ${d.api?.status ?? "—"}`);
      setSamples((s) => [...s.slice(-59), { t: Date.now(), ms: d.home?.ms ?? 0, ok: !!d.home?.ok, status: d.home?.status ?? 0 }]);
    } catch { /* mantém histórico */ }
  }

  useEffect(() => {
    if (!url || !running) { if (timer.current) clearInterval(timer.current); return; }
    tick();
    timer.current = setInterval(tick, 5000);
    return () => { if (timer.current) clearInterval(timer.current); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [url, running]);

  if (!url) return null;

  const last = samples[samples.length - 1];
  const avg = samples.length ? Math.round(samples.reduce((a, s) => a + s.ms, 0) / samples.length) : 0;
  const okRate = samples.length ? Math.round((samples.filter((s) => s.ok).length / samples.length) * 100) : 0;
  const max = Math.max(1, ...samples.map((s) => s.ms));
  const up = backend === "suportado";

  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-2">
        <div>
          <CardTitle className="flex items-center gap-2"><Activity className="size-4" /> Monitoramento em tempo real</CardTitle>
          <CardDescription>Backend do SaaS · ping a cada 5s (ao vivo)</CardDescription>
        </div>
        <Button size="sm" variant="outline" onClick={() => setRunning((r) => !r)}>
          {running ? <><Pause className="mr-1 size-3.5" /> Pausar</> : <><Play className="mr-1 size-3.5" /> Retomar</>}
        </Button>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-lg border p-3">
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground"><Server className="size-3.5" /> Backend</div>
            <div className="mt-1 flex items-center gap-1.5">
              <span className={`inline-block size-2.5 rounded-full ${up ? "bg-emerald-500 animate-pulse" : backend === "—" ? "bg-slate-400" : "bg-red-500"}`} />
              <span className="text-sm font-semibold" style={{ color: up ? "#16a34a" : backend === "—" ? "#64748b" : "#dc2626" }}>
                {up ? "Suportado" : backend === "—" ? "aguardando…" : "Indisponível"}
              </span>
            </div>
          </div>
          <div className="rounded-lg border p-3">
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground"><Zap className="size-3.5" /> Latência</div>
            <p className="mt-1 text-lg font-bold tabular-nums" style={{ color: !last ? "#64748b" : last.ms < 800 ? "#16a34a" : last.ms < 2000 ? "#ca8a04" : "#dc2626" }}>{last ? `${last.ms}ms` : "—"}</p>
          </div>
          <div className="rounded-lg border p-3">
            <div className="text-xs text-muted-foreground">Média / Uptime</div>
            <p className="mt-1 text-lg font-bold tabular-nums">{avg}ms · {okRate}%</p>
          </div>
          <div className="rounded-lg border p-3">
            <div className="text-xs text-muted-foreground">Requisições</div>
            <p className="mt-1 text-lg font-bold tabular-nums">{reqCount}</p>
            <p className="text-[10px] text-muted-foreground">{apiNote}</p>
          </div>
        </div>

        {/* mini gráfico de latência (sparkline por barras) */}
        <div>
          <div className="mb-1 flex items-center justify-between text-[11px] text-muted-foreground">
            <span>Latência (últimas {samples.length} medições)</span>
            <span>pico {max}ms</span>
          </div>
          <div className="flex h-16 items-end gap-0.5 rounded-md border bg-muted/30 p-1">
            {samples.map((s, i) => (
              <div key={i} title={`${s.ms}ms · HTTP ${s.status}`}
                className="flex-1 rounded-sm transition-all"
                style={{ height: `${Math.max(6, (s.ms / max) * 100)}%`, background: s.ok ? (s.ms < 800 ? "#22c55e" : s.ms < 2000 ? "#eab308" : "#f97316") : "#ef4444" }} />
            ))}
            {samples.length === 0 && <span className="m-auto text-xs text-muted-foreground">coletando dados…</span>}
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          {up ? <CheckCircle2 className="size-3.5 text-emerald-500" /> : <AlertTriangle className="size-3.5 text-amber-500" />}
          {up ? "Backend respondendo normalmente." : "Backend não está respondendo — verifique o deploy/serverless."}
        </div>
      </CardContent>
    </Card>
  );
}
