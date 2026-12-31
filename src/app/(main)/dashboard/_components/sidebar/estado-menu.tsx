"use client";

import { useEffect, useState } from "react";

import Link from "next/link";
import { usePathname } from "next/navigation";

import type { ResumoMenu } from "@/app/api/menu/route";

/** Números do menu. Relê ao trocar de tela, no máximo uma vez por minuto. */
let guardado: { em: number; valor: ResumoMenu } | null = null;
export function useResumo() {
  const path = usePathname();
  const [resumo, setResumo] = useState<ResumoMenu | null>(guardado?.valor ?? null);
  // biome-ignore lint/correctness/useExhaustiveDependencies: a troca de tela é o gatilho
  useEffect(() => {
    if (guardado && Date.now() - guardado.em < 60_000) return;
    let vivo = true;
    fetch("/api/menu", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((v: ResumoMenu | null) => {
        if (!v) return;
        guardado = { em: Date.now(), valor: v };
        if (vivo) setResumo(v);
      })
      .catch(() => {});
    return () => {
      vivo = false;
    };
  }, [path]);
  return resumo;
}

export function EstadoMenu({ resumo }: { resumo: ResumoMenu | null }) {
  if (!resumo?.medidos) return null;
  const fora = resumo.medidos - resumo.noAr;
  return (
    <Link
      href="/dashboard/default"
      title={`${resumo.noAr} de ${resumo.medidos} no ar`}
      className="block rounded-xl border border-sidebar-border bg-background p-3 outline-hidden transition-colors hover:border-foreground/20 focus-visible:ring-2 focus-visible:ring-sidebar-ring group-data-[collapsible=icon]:grid group-data-[collapsible=icon]:size-8 group-data-[collapsible=icon]:place-items-center group-data-[collapsible=icon]:p-0"
    >
      <span
        className={`hidden size-2.5 rounded-full group-data-[collapsible=icon]:block ${fora ? "bg-destructive" : "bg-emerald-600"}`}
      />
      <span className="block group-data-[collapsible=icon]:hidden">
        <span className="flex items-baseline justify-between gap-2 whitespace-nowrap text-[13px]">
          <span className="font-medium">{fora ? `${fora} fora do ar` : "Tudo no ar"}</span>
          <span className="font-mono text-[12px] text-muted-foreground tabular-nums">
            {resumo.noAr}/{resumo.medidos}
          </span>
        </span>
        <span className="mt-2 flex h-1.5 gap-[2px]" aria-hidden>
          {Array.from({ length: resumo.medidos }, (_, i) => (
            <span
              // biome-ignore lint/suspicious/noArrayIndexKey: riscos iguais, só a quantidade importa
              key={i}
              className={`flex-1 rounded-full ${i < resumo.noAr ? "bg-[var(--bt-linha)]" : "bg-destructive"}`}
            />
          ))}
        </span>
      </span>
    </Link>
  );
}
