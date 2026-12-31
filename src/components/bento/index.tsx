"use client";

import * as React from "react";

import Link from "next/link";

import { ArrowUpRight } from "lucide-react";

import { FORMATOS, type Formato } from "@/lib/formatos";
import { cn } from "@/lib/utils";

// Peças do painel em blocos: as mesmas em todas as rotas, com as cores --bt-* do tema.
const CURVA = "cubic-bezier(0.22, 1, 0.36, 1)";
export const PALETA = ["var(--bt-cor)", "var(--bt-cor2)", "var(--bt-c3)", "var(--bt-c4)", "var(--bt-c5)", "var(--bt-c6)"];

function useMontado() {
  const [on, setOn] = React.useState(false);
  React.useEffect(() => {
    const id = requestAnimationFrame(() => setOn(true));
    return () => cancelAnimationFrame(id);
  }, []);
  return on;
}

export function Grade({ className, children }: { className?: string; children: React.ReactNode }) {
  return <div className={cn("grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4", className)}>{children}</div>;
}

export function Bloco({
  titulo,
  nota,
  acao,
  className,
  corpo,
  children,
}: {
  titulo?: React.ReactNode;
  nota?: React.ReactNode;
  acao?: React.ReactNode;
  className?: string;
  corpo?: string;
  children: React.ReactNode;
}) {
  return (
    <section
      className={cn(
        "relative flex min-w-0 flex-col overflow-hidden rounded-[26px] border border-border bg-card p-5 text-card-foreground",
        className,
      )}
    >
      {(titulo ?? acao) && (
        <header className="mb-4 flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
          <div className="min-w-0">
            {titulo && <h2 className="font-medium text-[15px] tracking-[-0.01em]">{titulo}</h2>}
            {nota && <p className="mt-0.5 text-[13px] text-muted-foreground">{nota}</p>}
          </div>
          {acao}
        </header>
      )}
      {corpo ? <div className={corpo}>{children}</div> : children}
    </section>
  );
}

/** Cabeçalho da rota: título grande, uma frase e as ações. */
export function Topo({ titulo, texto, children }: { titulo: string; texto?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4 rounded-[26px] border border-border bg-card p-5 sm:p-6">
      <div className="min-w-0 max-w-2xl">
        <h1 className="font-semibold text-[28px] leading-[1.1] tracking-[-0.03em] sm:text-[34px]">{titulo}</h1>
        {texto && <p className="mt-1.5 text-muted-foreground text-sm">{texto}</p>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </header>
  );
}

function useSubir(alvo: number) {
  const [v, setV] = React.useState(alvo);
  const antes = React.useRef(0);
  React.useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches || document.hidden) return setV(alvo);
    const de = antes.current;
    const t0 = performance.now();
    let id = 0;
    const passo = (t: number) => {
      const k = Math.min(1, (t - t0) / 700);
      setV(k === 1 ? alvo : de + (alvo - de) * (1 - (1 - k) ** 4));
      if (k < 1) id = requestAnimationFrame(passo);
    };
    id = requestAnimationFrame(passo);
    antes.current = alvo;
    return () => cancelAnimationFrame(id);
  }, [alvo]);
  return v;
}

const TONS = {
  claro: "border-border bg-card text-card-foreground",
  cor: "border-transparent bg-[var(--bt-cor)] text-[color:var(--bt-sobre)]",
  lilas: "border-transparent bg-[var(--bt-cor2)] text-[oklch(0.22_0.05_300)]",
  escuro: "border-transparent bg-foreground text-background",
} as const;

/** Um número com o que ele significa. `valor` aceita texto quando não é conta. */
export function Numero({
  rotulo,
  valor,
  formato = "n0",
  nota,
  tom = "claro",
  serie,
  href,
  className,
}: {
  rotulo: string;
  valor: number | string;
  formato?: Formato;
  nota?: React.ReactNode;
  tom?: keyof typeof TONS;
  serie?: number[];
  href?: string;
  className?: string;
}) {
  const subindo = useSubir(typeof valor === "number" ? valor : 0);
  const texto = typeof valor === "number" ? FORMATOS[formato](formato === "n0" ? Math.round(subindo) : subindo) : valor;
  const maior = Math.max(1, ...(serie ?? []));
  const apagado = tom === "claro" ? "text-muted-foreground" : "opacity-75";
  const dentro = (
    <>
      <span className={cn("flex items-center justify-between gap-2 text-[13px]", apagado)}>
        {rotulo}
        {href && (
          <ArrowUpRight
            className="size-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 motion-reduce:transform-none"
            aria-hidden
          />
        )}
      </span>
      <span
        className={cn(
          "mt-auto truncate pt-6 font-mono font-semibold tabular-nums leading-none tracking-[-0.04em]",
          String(texto).length > 11 ? "text-[24px] xl:text-[28px]" : "text-[34px]",
        )}
        title={String(texto)}
      >
        {texto}
      </span>
      {serie && serie.length > 1 && (
        <span className="mt-3 flex h-8 items-end gap-[2px]" aria-hidden>
          {serie.map((v, i) => (
            <span
              // biome-ignore lint/suspicious/noArrayIndexKey: posição fixa no tempo
              key={i}
              className="flex-1 rounded-[2px] bg-current opacity-60"
              style={{ height: `${v ? 14 + (v / maior) * 86 : 6}%` }}
            />
          ))}
        </span>
      )}
      {nota && <span className={cn("mt-2 text-[13px]", apagado)}>{nota}</span>}
    </>
  );
  const classe = cn(
    "group relative flex min-h-[148px] min-w-0 flex-col overflow-hidden rounded-[26px] border p-5",
    TONS[tom],
    className,
  );
  return href ? (
    <Link href={href} className={cn(classe, "outline-hidden focus-visible:ring-2 focus-visible:ring-ring")}>
      {dentro}
    </Link>
  ) : (
    <div className={classe}>{dentro}</div>
  );
}

export type Ponto = { nome: string; valor: number; dica?: string; cor?: string };

/** Colunas no tempo. O valor da coluna apontada aparece em cima. */
export function Colunas({
  dados,
  formato = "n0",
  altura = 160,
  cor = "var(--bt-cor)",
}: {
  dados: Ponto[];
  formato?: Formato;
  altura?: number;
  cor?: string;
}) {
  const montado = useMontado();
  const [em, setEm] = React.useState<number | null>(null);
  const maior = Math.max(1, ...dados.map((d) => d.valor));
  const f = FORMATOS[formato];
  const foco = em == null ? null : dados[em];
  const total = dados.reduce((t, d) => t + d.valor, 0);
  if (!total) return <Vazio>Nada registrado no período.</Vazio>;
  return (
    <div className="flex flex-1 flex-col">
      <p className="mb-2 h-5 text-[13px] text-muted-foreground" aria-live="off">
        {foco ? (
          <>
            {foco.dica ?? foco.nome}: <span className="font-mono text-foreground tabular-nums">{f(foco.valor)}</span>
          </>
        ) : (
          <>
            Total: <span className="font-mono text-foreground tabular-nums">{f(total)}</span>
          </>
        )}
      </p>
      <div
        role="img"
        aria-label={`${dados.length} colunas, total de ${f(total)}, maior de ${f(maior)}`}
        className="flex flex-1 items-end gap-[3px]"
        style={{ minHeight: altura }}
        onPointerLeave={() => setEm(null)}
      >
        {dados.map((d, i) => (
          <span key={d.nome} className="flex h-full flex-1 items-end" onPointerEnter={() => setEm(i)}>
            <span
              className="block w-full rounded-[5px] motion-reduce:transition-none"
              style={{
                height: montado ? `${d.valor ? 6 + (d.valor / maior) * 94 : 2}%` : "2%",
                background: d.valor ? cor : "var(--border)",
                opacity: em == null || em === i ? 1 : 0.35,
                transition: `height 800ms ${CURVA} ${i * 14}ms, opacity 180ms ease`,
              }}
            />
          </span>
        ))}
      </div>
      <div className="mt-2 flex justify-between text-[12px] text-muted-foreground">
        <span>{dados[0]?.nome}</span>
        <span>{dados.at(-1)?.nome}</span>
      </div>
    </div>
  );
}

/** Ranking em faixas horizontais, com "ver todos" quando passa de `limite`. */
export function Faixas({
  dados,
  formato = "n0",
  limite = 6,
  cor = "var(--bt-cor)",
  vazio = "Sem dados ainda.",
}: {
  dados: (Ponto & { href?: string })[];
  formato?: Formato;
  limite?: number;
  cor?: string;
  vazio?: string;
}) {
  const montado = useMontado();
  const [tudo, setTudo] = React.useState(false);
  const f = FORMATOS[formato];
  const maior = Math.max(1, ...dados.map((d) => Math.abs(d.valor)));
  const lista = tudo ? dados : dados.slice(0, limite);
  if (!dados.length) return <Vazio>{vazio}</Vazio>;
  return (
    <>
      <ul className="flex flex-col gap-1.5">
        {lista.map((d, i) => {
          const linha = (
            <>
              <span
                aria-hidden
                className="absolute inset-y-0 left-0 rounded-[10px] motion-reduce:transition-none"
                style={{
                  width: montado ? `${Math.max(2, (Math.abs(d.valor) / maior) * 100)}%` : "0%",
                  background: d.valor < 0 ? "var(--destructive)" : cor,
                  opacity: d.valor ? 0.34 : 0.1,
                  transition: `width 800ms ${CURVA} ${i * 40}ms`,
                }}
              />
              <span className="relative min-w-0 truncate">{d.nome}</span>
              <span className="relative shrink-0 font-mono tabular-nums">{f(d.valor)}</span>
            </>
          );
          const c = "relative flex min-h-9 items-center justify-between gap-3 overflow-hidden rounded-[10px] px-3 text-sm";
          return (
            <li key={d.nome}>
              {d.href ? (
                <Link href={d.href} className={cn(c, "outline-hidden hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring")}>
                  {linha}
                </Link>
              ) : (
                <div className={c}>{linha}</div>
              )}
            </li>
          );
        })}
      </ul>
      {dados.length > limite && (
        <button
          type="button"
          onClick={() => setTudo(!tudo)}
          className="mt-2 min-h-9 self-start text-[13px] text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
        >
          {tudo ? "Mostrar menos" : `Mostrar os ${dados.length}`}
        </button>
      )}
    </>
  );
}

/** Partes de um todo em anel, com a lista ao lado. */
export function Rosca({
  dados,
  formato = "n0",
  centro,
  cores = PALETA,
}: {
  dados: Ponto[];
  formato?: Formato;
  centro?: string;
  cores?: string[];
}) {
  const montado = useMontado();
  const [em, setEm] = React.useState<number | null>(null);
  const f = FORMATOS[formato];
  const cheios = dados.filter((d) => d.valor > 0);
  const total = cheios.reduce((t, d) => t + d.valor, 0);
  if (!total) return <Vazio>Sem dados ainda.</Vazio>;
  const R = 42;
  const volta = 2 * Math.PI * R;
  let ate = 0;
  const foco = em == null ? null : cheios[em];
  return (
    <div className="flex flex-1 flex-wrap items-center gap-x-6 gap-y-4">
      <div className="relative mx-auto size-36 shrink-0">
        <svg viewBox="0 0 100 100" className="-rotate-90 size-full" role="img" aria-label={cheios.map((d) => `${d.nome}: ${f(d.valor)}`).join(", ")}>
          {cheios.map((d, i) => {
            const parte = (d.valor / total) * volta;
            const inicio = ate;
            ate += parte;
            const folga = cheios.length > 1 ? 1.6 : 0;
            return (
              <circle
                key={d.nome}
                cx="50"
                cy="50"
                r={R}
                fill="none"
                stroke={d.cor ?? cores[i % cores.length]}
                strokeWidth={em === i ? 15 : 12}
                strokeDasharray={`${montado ? Math.max(0.5, parte - folga) : 0} ${volta}`}
                strokeDashoffset={-inicio}
                onPointerEnter={() => setEm(i)}
                onPointerLeave={() => setEm(null)}
                className="motion-reduce:transition-none"
                style={{ transition: `stroke-dasharray 900ms ${CURVA} ${i * 70}ms, stroke-width 180ms ease` }}
              />
            );
          })}
        </svg>
        <div className="pointer-events-none absolute inset-0 grid place-content-center text-center">
          <span className={cn("font-mono font-semibold tabular-nums tracking-[-0.04em]", formato === "brl" ? "text-[13px]" : "text-2xl")}>
            {f(foco?.valor ?? total)}
          </span>
          <span className="max-w-20 truncate text-[11px] text-muted-foreground">{foco?.nome ?? centro ?? "no total"}</span>
        </div>
      </div>
      <ul className="min-w-36 flex-1 space-y-1.5 text-sm">
        {cheios.map((d, i) => (
          <li key={d.nome} className="flex items-center gap-2" onPointerEnter={() => setEm(i)} onPointerLeave={() => setEm(null)}>
            <span className="size-2.5 shrink-0 rounded-full" style={{ background: d.cor ?? cores[i % cores.length] }} aria-hidden />
            <span className="min-w-0 flex-1 truncate">{d.nome}</span>
            <span className="font-mono text-muted-foreground tabular-nums">{f(d.valor)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Duas ou três séries no mesmo eixo, com o zero marcado quando há valor negativo. */
export function Linhas({
  rotulos,
  series,
  formato = "brl",
  altura = 220,
}: {
  rotulos: string[];
  series: { nome: string; valores: number[]; cor: string; area?: boolean }[];
  formato?: Formato;
  altura?: number;
}) {
  const [em, setEm] = React.useState<number | null>(null);
  const id = React.useId();
  const todos = series.flatMap((s) => s.valores);
  if (!todos.some(Boolean)) return <Vazio>Nenhum lançamento no período.</Vazio>;
  const max = Math.max(0, ...todos);
  const min = Math.min(0, ...todos);
  const L = 600;
  const A = altura;
  const x = (i: number) => (rotulos.length < 2 ? L / 2 : (i / (rotulos.length - 1)) * (L - 16) + 8);
  const y = (v: number) => 10 + (1 - (v - min) / (max - min || 1)) * (A - 20);
  const traco = (vs: number[]) =>
    vs
      .map((v, i) => {
        if (!i) return `M ${x(0)} ${y(v)}`;
        const m = (x(i - 1) + x(i)) / 2;
        return `C ${m} ${y(vs[i - 1])}, ${m} ${y(v)}, ${x(i)} ${y(v)}`;
      })
      .join(" ");
  const f = FORMATOS[formato];
  const i = em ?? rotulos.length - 1;
  return (
    <div className="flex flex-1 flex-col">
      <dl className="mb-3 flex flex-wrap gap-x-6 gap-y-1 text-[13px]">
        <div className="text-muted-foreground">{rotulos[i]}</div>
        {series.map((s) => (
          <div key={s.nome} className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-full" style={{ background: s.cor }} aria-hidden />
            <dt className="text-muted-foreground">{s.nome}</dt>
            <dd className="font-mono tabular-nums">{f(s.valores[i] ?? 0)}</dd>
          </div>
        ))}
      </dl>
      <svg
        viewBox={`0 0 ${L} ${A}`}
        preserveAspectRatio="none"
        className="w-full flex-1 touch-pan-y"
        style={{ minHeight: A }}
        role="img"
        aria-label={series.map((s) => `${s.nome}: ${s.valores.map(f).join(", ")}`).join(". ")}
        onPointerMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          setEm(Math.min(rotulos.length - 1, Math.max(0, Math.round(((e.clientX - r.left) / r.width) * (rotulos.length - 1)))));
        }}
        onPointerLeave={() => setEm(null)}
      >
        <line x1="0" x2={L} y1={y(0)} y2={y(0)} stroke="var(--border)" vectorEffect="non-scaling-stroke" />
        {em != null && (
          <line x1={x(em)} x2={x(em)} y1="0" y2={A} stroke="var(--border)" vectorEffect="non-scaling-stroke" />
        )}
        {series.map((s, k) => (
          <g key={s.nome}>
            {s.area && (
              <>
                <linearGradient id={`${id}-${k}`} x1="0" x2="0" y1="0" y2="1">
                  <stop offset="0%" stopColor={s.cor} stopOpacity="0.4" />
                  <stop offset="100%" stopColor={s.cor} stopOpacity="0" />
                </linearGradient>
                <path
                  d={`${traco(s.valores)} L ${x(rotulos.length - 1)} ${y(0)} L ${x(0)} ${y(0)} Z`}
                  fill={`url(#${id}-${k})`}
                  className="bt-sobe"
                />
              </>
            )}
            <path
              d={traco(s.valores)}
              pathLength={1}
              fill="none"
              stroke={s.cor}
              strokeWidth="2.5"
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
              className="bt-sobe"
            />
          </g>
        ))}
      </svg>
      <div className="mt-2 flex justify-between text-[12px] text-muted-foreground">
        {rotulos.map((r) => (
          <span key={r}>{r}</span>
        ))}
      </div>
    </div>
  );
}

const SELOS = {
  bom: "bg-[color-mix(in_oklab,var(--bt-cor)_30%,transparent)] text-[color:var(--bt-tinta)]",
  atencao: "bg-amber-500/15 text-amber-700 dark:text-amber-400",
  ruim: "bg-destructive/12 text-destructive",
  neutro: "bg-muted text-muted-foreground",
  lilas: "bg-[color-mix(in_oklab,var(--bt-cor2)_26%,transparent)] text-foreground",
} as const;
export type TomSelo = keyof typeof SELOS;
export function Selo({ tom = "neutro", children }: { tom?: TomSelo; children: React.ReactNode }) {
  return (
    <span className={cn("inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 font-medium text-[12px]", SELOS[tom])}>
      {children}
    </span>
  );
}

export function Vazio({ children, acao }: { children: React.ReactNode; acao?: React.ReactNode }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-3 py-10 text-center text-muted-foreground text-sm">
      <p className="max-w-prose">{children}</p>
      {acao}
    </div>
  );
}

/** Pílulas de escolha única. */
export function Abas<T extends string>({
  valor,
  aoMudar,
  opcoes,
  rotulo,
}: {
  valor: T;
  aoMudar: (v: T) => void;
  opcoes: readonly (readonly [T, string, number?])[];
  rotulo: string;
}) {
  return (
    <fieldset className="flex max-w-full gap-0.5 overflow-x-auto rounded-full border bg-muted/50 p-0.5 [scrollbar-width:none]" aria-label={rotulo}>
      {opcoes.map(([k, nome, q]) => (
        <button
          key={k}
          type="button"
          aria-pressed={valor === k}
          onClick={() => aoMudar(k)}
          className={cn(
            "min-h-9 shrink-0 whitespace-nowrap rounded-full px-4 font-medium text-[13px] outline-hidden transition-colors focus-visible:ring-2 focus-visible:ring-ring",
            valor === k ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground",
          )}
        >
          {nome}
          {q != null && <span className="ml-1.5 font-mono text-[12px] tabular-nums opacity-70">{q}</span>}
        </button>
      ))}
    </fieldset>
  );
}
