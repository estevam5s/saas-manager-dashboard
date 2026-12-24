"use client";

import * as React from "react";

import { BellOff, Pause, Play, RotateCcw } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const PRESETS = [25, 45, 90];

// Timer de foco (Pomodoro) funcional: start/pause/reset + presets.
export function FocusCard() {
  const [minutes, setMinutes] = React.useState(90);
  const [secondsLeft, setSecondsLeft] = React.useState(90 * 60);
  const [running, setRunning] = React.useState(false);

  React.useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      setSecondsLeft((s) => {
        if (s <= 1) { setRunning(false); return 0; }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [running]);

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const ss = String(secondsLeft % 60).padStart(2, "0");
  const pct = minutes ? ((minutes * 60 - secondsLeft) / (minutes * 60)) * 100 : 0;

  function setPreset(m: number) { setMinutes(m); setSecondsLeft(m * 60); setRunning(false); }
  function reset() { setSecondsLeft(minutes * 60); setRunning(false); }

  return (
    <Card className="shadow-xs">
      <CardHeader>
        <CardTitle>Foco</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-4">
            <div className="text-3xl tabular-nums tracking-tight">{mm}:{ss}</div>
            <div className="flex gap-1">
              <Button size="icon" variant="outline" onClick={reset} title="Reiniciar"><RotateCcw className="size-4" /></Button>
              <Button className="min-w-20" onClick={() => setRunning((r) => !r)}>
                {running ? <><Pause className="size-4" /> Pausar</> : <><Play className="size-4" /> Iniciar</>}
              </Button>
            </div>
          </div>

          <div className="bg-muted h-1.5 w-full overflow-hidden rounded-full">
            <div className="bg-primary h-full transition-all" style={{ width: `${pct}%` }} />
          </div>

          <div className="flex gap-1.5">
            {PRESETS.map((m) => (
              <Button key={m} size="sm" variant={minutes === m ? "default" : "outline"} className="h-7 px-2 text-xs" onClick={() => setPreset(m)}>{m}min</Button>
            ))}
          </div>

          <div className="text-muted-foreground flex items-center gap-2 text-xs">
            <BellOff className="size-3" />
            <span>{running ? "Em foco · sem notificações" : "Pronto para focar"}</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
