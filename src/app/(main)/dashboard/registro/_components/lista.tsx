"use client";

import { useMemo, useState } from "react";

import { Search } from "lucide-react";

import { Abas, Bloco, Selo, Vazio } from "@/components/bento";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export type Evento = {
  id: string | number;
  action: string;
  detail: string | null;
  level: string | null;
  actor: string | null;
  created_at: string;
};

const ACOES: Record<string, string> = {
  "offer.created": "Oferta criada",
  "user.plan_changed": "Plano trocado",
  "user.alert": "Aviso registrado",
  "backup.download": "Backup baixado",
};
const NIVEL: Record<string, ["neutro" | "atencao" | "ruim", string]> = {
  info: ["neutro", "comum"],
  warning: ["atencao", "atenção"],
  error: ["ruim", "erro"],
};
const areaDe = (a: string) => a.split(/[.:_]/)[0];
const AREAS: Record<string, string> = { cofre: "Cofre", offer: "Ofertas", user: "Usuários", backup: "Backups" };
const FUSO = { timeZone: "America/Sao_Paulo" } as const;

export function RegistroLista({ eventos, erro }: { eventos: Evento[]; erro: string | null }) {
  const [busca, setBusca] = useState("");
  const [area, setArea] = useState("todas");
  const [quantos, setQuantos] = useState(40);
  const areas = useMemo(() => {
    const m = new Map<string, number>();
    for (const e of eventos) m.set(areaDe(e.action), (m.get(areaDe(e.action)) ?? 0) + 1);
    return [...m].sort((a, b) => b[1] - a[1]).slice(0, 6);
  }, [eventos]);
  const t = busca.trim().toLowerCase();
  const lista = eventos.filter(
    (e) =>
      (area === "todas" || areaDe(e.action) === area) &&
      (!t || `${e.action} ${ACOES[e.action] ?? ""} ${e.detail ?? ""} ${e.actor ?? ""}`.toLowerCase().includes(t)),
  );
  const dias = new Map<string, Evento[]>();
  for (const e of lista.slice(0, quantos)) {
    const d = new Date(e.created_at).toLocaleDateString("pt-BR", { ...FUSO, weekday: "long", day: "numeric", month: "long" });
    dias.set(d, [...(dias.get(d) ?? []), e]);
  }
  return (
    <Bloco
      titulo={`${lista.length} ${lista.length === 1 ? "acontecimento" : "acontecimentos"}`}
      acao={
        <div className="flex w-full flex-wrap items-center gap-2 lg:w-auto">
          <Abas
            rotulo="Área"
            valor={area}
            aoMudar={setArea}
            opcoes={[["todas", "Tudo", eventos.length], ...areas.map(([a, n]) => [a, AREAS[a] ?? a, n] as const)]}
          />
          <div className="relative w-full sm:w-56">
            <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
            <Input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar no registro" aria-label="Buscar no registro" className="pl-9" />
          </div>
        </div>
      }
    >
      {erro ? (
        <Vazio>Não consegui ler o registro: {erro}</Vazio>
      ) : !lista.length ? (
        <Vazio>{eventos.length ? "Nada com esse filtro." : "Nada registrado ainda."}</Vazio>
      ) : (
        [...dias].map(([d, es]) => (
          <section key={d} className="mt-4 first:mt-0">
            <h3 className="mb-1 text-[13px] text-muted-foreground first-letter:uppercase">{d}</h3>
            <ul className="divide-y">
              {es.map((e) => (
                <li key={e.id} className="grid gap-x-4 gap-y-1 py-3 text-sm sm:grid-cols-[4rem_1fr_auto]">
                  <time dateTime={e.created_at} className="font-mono text-[13px] text-muted-foreground tabular-nums">
                    {new Date(e.created_at).toLocaleTimeString("pt-BR", { ...FUSO, hour: "2-digit", minute: "2-digit" })}
                  </time>
                  <div className="min-w-0">
                    <p className="font-medium">{ACOES[e.action] ?? e.action}</p>
                    {e.detail && <p className="break-words text-[13px] text-muted-foreground">{e.detail}</p>}
                  </div>
                  <div className="flex items-center gap-2 text-[13px] text-muted-foreground">
                    {e.actor}
                    {e.level && e.level !== "info" && <Selo tom={NIVEL[e.level]?.[0]}>{NIVEL[e.level]?.[1] ?? e.level}</Selo>}
                  </div>
                </li>
              ))}
            </ul>
          </section>
        ))
      )}
      {lista.length > quantos && (
        <Button variant="outline" className="mt-4 self-center" onClick={() => setQuantos(quantos + 40)}>
          Mostrar mais
        </Button>
      )}
    </Bloco>
  );
}
