"use client";

import { useEffect, useState } from "react";
import { Database, Table2 } from "lucide-react";

const FREE_LIMIT = 500 * 1024 * 1024; // 500 MB (tier free)

function useCountUp(target: number, ms = 900) {
  const [v, setV] = useState(0);
  useEffect(() => {
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / ms);
      const eased = 1 - Math.pow(1 - p, 3);
      setV(target * eased);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, ms]);
  return v;
}

export function SupabaseStorage({ sizeBytes, tables, projectRef }: { sizeBytes: number; tables: number; projectRef?: string }) {
  const pct = Math.min(100, (sizeBytes / FREE_LIMIT) * 100);
  const animPct = useCountUp(pct);
  const animMb = useCountUp(sizeBytes / 1024 / 1024);
  const animTables = useCountUp(tables);
  const barColor = pct < 60 ? "#3FCF8E" : pct < 85 ? "#f59e0b" : "#ef4444";

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between text-sm">
        <span className="text-muted-foreground flex items-center gap-1.5"><Table2 className="size-4" /> Tabelas</span>
        <span className="font-semibold tabular-nums">{Math.round(animTables)}</span>
      </div>
      <div className="flex items-center justify-between text-sm">
        <span className="text-muted-foreground flex items-center gap-1.5"><Database className="size-4" /> Armazenamento</span>
        <span className="font-semibold tabular-nums">{animMb.toFixed(1)} MB</span>
      </div>
      <div className="bg-muted relative h-2.5 w-full overflow-hidden rounded-full">
        <div className="h-full rounded-full transition-[width] duration-700 ease-out"
          style={{ width: `${animPct}%`, background: `linear-gradient(90deg, ${barColor}, ${barColor}bb)` }} />
      </div>
      <div className="flex items-center justify-between text-xs">
        <span className="text-muted-foreground tabular-nums">{animPct.toFixed(1)}% de 500 MB (free)</span>
        {projectRef && <span className="text-muted-foreground font-mono">{projectRef}</span>}
      </div>
    </div>
  );
}
