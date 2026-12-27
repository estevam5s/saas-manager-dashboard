"use client";

import * as React from "react";

import Link from "next/link";

import { ArrowUpRight, CircleAlert, CircleCheck, TriangleAlert } from "lucide-react";

import type { Alerta, Painel, SistemaPainel } from "@/lib/painel-server";
import { cn } from "@/lib/utils";

const CURVA = "cubic-bezier(0.22, 1, 0.36, 1)";
const COR = "var(--bt-cor)";
const COR2 = "var(--bt-cor2)";
const PALETA = [COR, COR2, "var(--bt-c3)", "var(--bt-c4)", "var(--bt-c5)", "var(--bt-c6)"];

const n0 = (v: number) => new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 0 }).format(v);
const n1 = (v: number) => new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 }).format(v);
const brl = (v: number) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(v);
const dataCurta = (iso: string) =>
  new Date(`${iso}T12:00:00`).toLocaleDateString("pt-BR", { day: "numeric", month: "short" }).replace(".", "");
const media = (v: number[]) => (v.length ? v.reduce((a, b) => a + b, 0) / v.length : null);
const soma = (v: { n: number }[]) => v.reduce((a, b) => a + b.n, 0);
/** Quanto mudou. Sem base anterior não há porcentagem, e dizer "+100%" seria inventar. */
const variacao = (agora: number, antes: number) => (antes ? ((agora - antes) / antes) * 100 : null);
const texVar = (v: number | null) =>
  v == null ? "sem período anterior" : `${v >= 0 ? "+" : "−"}${n1(Math.abs(v))}% sobre o período anterior`;

function useMontado() {
  const [on, setOn] = React.useState(false);
  React.useEffect(() => {
    const id = requestAnimationFrame(() => setOn(true));
    return () => cancelAnimationFrame(id);
  }, []);
  return on;
}

function curva(pts: (readonly [number, number])[]) {
  return pts
    .map(([x, y], i) => {
      if (!i) return `M ${x.toFixed(1)} ${y.toFixed(1)}`;
      const [px, py] = pts[i - 1];
      const m = ((px + x) / 2).toFixed(1);
      return `C ${m} ${py.toFixed(1)}, ${m} ${y.toFixed(1)}, ${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(" ");
}

function Bloco({
  titulo,
  acao,
  className,
  children,
}: {
  titulo?: React.ReactNode;
  acao?: React.ReactNode;
  className?: string;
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
        <header className="mb-4 flex items-center justify-between gap-3">
          {titulo && <h2 className="font-medium text-[13px] text-muted-foreground">{titulo}</h2>}
          {acao}
        </header>
      )}
      {children}
    </section>
  );
}

/* Saudação, receita e visitas dos últimos 30 dias */
function Abertura({ p }: { p: Painel }) {
  const montado = useMontado();
  const mes = p.visitas.slice(-30);
  const maior = Math.max(1, ...mes.map((d) => d.n));
  const [em, setEm] = React.useState<number | null>(null);
  const [cumprimento, setCumprimento] = React.useState("Olá");
  React.useEffect(() => {
    const h = new Date().getHours();
    setCumprimento(h < 5 ? "Boa noite" : h < 12 ? "Bom dia" : h < 18 ? "Boa tarde" : "Boa noite");
  }, []);
  const foco = em == null ? null : mes[em];
  return (
    <Bloco className="sm:col-span-2">
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-4">
        <div className="min-w-0">
          <h1 className="font-semibold text-[28px] leading-[1.1] tracking-[-0.03em] sm:text-[34px]">
            {cumprimento}
            {p.nome && (
              <>
                , <span className="text-[color:var(--bt-tinta)]">{p.nome}</span>
              </>
            )}
          </h1>
          <p className="mt-1.5 text-muted-foreground text-sm">
            {n0(p.sistemas.length)} {p.sistemas.length === 1 ? "sistema" : "sistemas"} na carteira,{" "}
            {n0(p.sistemas.filter((s) => s.estado.online).length)} no ar agora.
          </p>
        </div>
        <div className="sm:text-right">
          <p className="text-[12px] text-muted-foreground">Receita recorrente por mês</p>
          <p className="font-mono font-semibold text-[34px] tabular-nums leading-none tracking-[-0.04em] sm:text-[40px]">
            {brl(p.totais.mrr)}
          </p>
          <p className="mt-1.5 text-[12px] text-muted-foreground">Stripe, lida pelo Trilho</p>
        </div>
      </div>
      <div className="mt-6 flex flex-1 flex-col">
        <div
          className="flex flex-1 items-end gap-[3px]"
          style={{ minHeight: 72 }}
          onPointerLeave={() => setEm(null)}
          role="img"
          aria-label={`Visitas por dia nos últimos 30 dias, ${n0(soma(mes))} no total`}
        >
          {mes.map((d, i) => (
            <span
              key={d.dia}
              onPointerEnter={() => setEm(i)}
              className="flex h-full flex-1 items-end"
              title={`${dataCurta(d.dia)}: ${n0(d.n)} visitas`}
            >
              <span
                className="block w-full rounded-[4px] motion-reduce:transition-none"
                style={{
                  height: montado ? `${d.n ? 12 + (d.n / maior) * 88 : 4}%` : "4%",
                  background: d.n ? COR : "var(--border)",
                  opacity: em == null || em === i ? 1 : 0.35,
                  transition: `height 900ms ${CURVA} ${i * 14}ms, opacity 200ms ease`,
                }}
              />
            </span>
          ))}
        </div>
        <div className="mt-2 flex items-center justify-between gap-2 font-mono text-[11px] text-muted-foreground">
          <span>{mes[0] && dataCurta(mes[0].dia)}</span>
          <span className="text-foreground">
            {foco ? `${dataCurta(foco.dia)}: ${n0(foco.n)}` : `${n0(soma(mes))} visitas em 30 dias`}
          </span>
          <span>hoje</span>
        </div>
      </div>
    </Bloco>
  );
}

/* Cartões em leque: clique traz para a frente */
function Leque({ sistemas }: { sistemas: SistemaPainel[] }) {
  const [ordem, setOrdem] = React.useState(() => sistemas.slice(0, 4).map((s) => s.slug));
  const por = new Map(sistemas.map((s) => [s.slug, s]));
  const frente = por.get(ordem[0]);
  return (
    <Bloco titulo="Em destaque">
      <div className="relative min-h-[176px] flex-1">
        {ordem.map((slug, i) => {
          const s = por.get(slug);
          if (!s) return null;
          return (
            <button
              key={slug}
              type="button"
              onClick={() => setOrdem([slug, ...ordem.filter((x) => x !== slug)])}
              aria-label={i ? `Trazer ${s.nome} para a frente` : `${s.nome}, em destaque`}
              className="absolute inset-x-0 bottom-0 flex h-[122px] flex-col justify-between rounded-[18px] p-4 text-left shadow-[0_-10px_24px_-16px_rgba(0,0,0,0.5)] outline-hidden ring-foreground transition-transform duration-500 focus-visible:ring-2 motion-reduce:transition-none"
              style={{
                background: PALETA[ordem.length > 1 ? [...ordem].sort().indexOf(slug) % PALETA.length : 0],
                color: "var(--bt-sobre)",
                transform: `translateY(${-i * 18}px) scale(${1 - i * 0.05})`,
                transitionTimingFunction: CURVA,
                zIndex: 10 - i,
              }}
            >
              <span className="flex items-center justify-between gap-2">
                <span className="truncate font-semibold text-[15px]">{s.nome}</span>
                {s.icone && (
                  // biome-ignore lint/performance/noImgElement: logo pequeno, vindo do depósito de imagens
                  <img src={s.icone} alt="" className="size-7 rounded-md bg-white/60 object-contain p-0.5" />
                )}
              </span>
              <span className="flex items-end justify-between gap-2">
                <span className="truncate font-mono text-[11px] opacity-80">{s.host}</span>
                <span className="font-mono font-semibold text-[13px] tabular-nums">
                  {s.estado.up30 == null ? "sem dado" : `${n1(s.estado.up30)}%`}
                </span>
              </span>
            </button>
          );
        })}
      </div>
      {frente && (
        <Link
          href={`/dashboard/products/${frente.slug}`}
          className="mt-3 inline-flex min-h-8 items-center gap-1 self-start text-[13px] underline-offset-4 hover:underline"
        >
          Abrir {frente.nome} <ArrowUpRight className="size-3.5" aria-hidden />
        </Link>
      )}
    </Bloco>
  );
}

/* Meia-lua: disponibilidade média */
function MeiaLua({ sistemas }: { sistemas: SistemaPainel[] }) {
  const montado = useMontado();
  const ups = sistemas.map((s) => s.estado.up30).filter((v): v is number => v != null);
  const v = media(ups);
  const meta = ups.filter((x) => x >= 99.5).length;
  // A régua vai de 95% a 100%: em 0 a 100 qualquer sistema pareceria cheio.
  const parte = v == null ? 0 : Math.max(0, Math.min(1, (v - 95) / 5));
  return (
    <Bloco titulo="Disponibilidade, 30 dias">
      <div className="relative mx-auto w-full max-w-[230px]">
        <svg viewBox="0 0 200 112" className="w-full" aria-hidden="true">
          <path
            d="M 14 102 A 86 86 0 0 1 186 102"
            fill="none"
            strokeWidth="16"
            strokeLinecap="round"
            style={{ stroke: "var(--muted)" }}
          />
          <path
            d="M 14 102 A 86 86 0 0 1 186 102"
            fill="none"
            strokeWidth="16"
            strokeLinecap="round"
            pathLength={1}
            className="motion-reduce:transition-none"
            style={{
              stroke: COR,
              strokeDasharray: `${montado ? parte : 0} 1.2`,
              opacity: parte ? 1 : 0,
              transition: `stroke-dasharray 1200ms ${CURVA}`,
            }}
          />
        </svg>
        <p className="absolute inset-x-0 bottom-0 text-center font-mono font-semibold text-[30px] tabular-nums leading-none tracking-[-0.04em]">
          {v == null ? "sem dado" : `${new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 2 }).format(v)}%`}
        </p>
      </div>
      <div className="mx-auto flex w-full max-w-[230px] justify-between font-mono text-[11px] text-muted-foreground">
        <span>95%</span>
        <span>100%</span>
      </div>
      <p className="mt-auto pt-3 text-[13px] text-muted-foreground">
        {ups.length ? `${meta} de ${ups.length} acima da meta de 99,5%.` : "O monitor ainda não mediu seus sistemas."}
      </p>
    </Bloco>
  );
}

/* Visitas contra o período anterior */
const FAIXAS = [
  { rotulo: "7 d", dias: 7 },
  { rotulo: "30 d", dias: 30 },
  { rotulo: "90 d", dias: 90 },
];
function Visitas({ dias }: { dias: Painel["visitas"] }) {
  const [faixa, setFaixa] = React.useState(1);
  const [em, setEm] = React.useState<number | null>(null);
  const id = React.useId();
  const q = FAIXAS[faixa].dias;
  const a = dias.slice(-q);
  const b = dias.slice(-2 * q, -q);
  const L = 600;
  const A = 220;
  const teto = Math.max(1, ...a.map((d) => d.n), ...b.map((d) => d.n));
  const ponto = (v: number, i: number, t: number) =>
    [(i / Math.max(1, t - 1)) * L, A - 10 - (v / teto) * (A - 30)] as const;
  const pa = a.map((d, i) => ponto(d.n, i, a.length));
  const la = curva(pa);
  const lb = curva(b.map((d, i) => ponto(d.n, i, b.length)));
  const i = em ?? a.length - 1;
  const [x, y] = pa[i] ?? [0, 0];
  const marcas = [0, 0.33, 0.66, 1].map((f) => a[Math.round(f * (a.length - 1))]?.dia).filter(Boolean);
  return (
    <Bloco
      titulo="Visitas aos sistemas"
      className="sm:col-span-2 lg:row-span-2"
      acao={
        <div role="radiogroup" aria-label="Período" className="inline-flex rounded-full border border-border p-0.5">
          {FAIXAS.map((f, k) => (
            // biome-ignore lint/a11y/useSemanticElements: controle segmentado; o papel de rádio diz qual está marcado
            <button
              key={f.dias}
              type="button"
              role="radio"
              aria-checked={k === faixa}
              onClick={() => {
                setFaixa(k);
                setEm(null);
              }}
              className={cn(
                "min-h-8 rounded-full px-3 font-medium font-mono text-[11px] outline-hidden transition-colors focus-visible:ring-2 focus-visible:ring-ring",
                k === faixa ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {f.rotulo}
            </button>
          ))}
        </div>
      }
    >
      <div className="flex flex-wrap items-end gap-x-8 gap-y-2">
        <div>
          <p className="flex items-center gap-2 text-[12px] text-muted-foreground">
            <span className="h-[3px] w-4 rounded-full" style={{ background: COR }} aria-hidden />
            {em == null ? `Últimos ${q} dias` : a[i] && dataCurta(a[i].dia)}
          </p>
          <p className="mt-1 font-mono font-semibold text-[22px] tabular-nums">
            {n0(em == null ? soma(a) : (a[i]?.n ?? 0))}
          </p>
        </div>
        <div>
          <p className="flex items-center gap-2 text-[12px] text-muted-foreground">
            <span className="h-0 w-4 border-muted-foreground border-t-2 border-dashed" aria-hidden />
            {em == null ? `${q} dias antes` : b[i] && dataCurta(b[i].dia)}
          </p>
          <p className="mt-1 font-mono font-semibold text-[22px] text-muted-foreground tabular-nums">
            {n0(em == null ? soma(b) : (b[i]?.n ?? 0))}
          </p>
        </div>
        <span className="rounded-full bg-muted px-3 py-1 font-medium text-[12px] sm:ml-auto">
          {texVar(variacao(soma(a), soma(b)))}
        </span>
      </div>
      <div
        className="relative mt-4 min-h-[220px] flex-1 touch-pan-y"
        onPointerMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          setEm(Math.max(0, Math.min(a.length - 1, Math.round(((e.clientX - r.left) / r.width) * (a.length - 1)))));
        }}
        onPointerLeave={() => setEm(null)}
        role="img"
        aria-label={`${n0(soma(a))} visitas em ${q} dias, contra ${n0(soma(b))} nos ${q} dias anteriores`}
      >
        <svg
          viewBox={`0 0 ${L} ${A}`}
          preserveAspectRatio="none"
          className="absolute inset-0 size-full"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" style={{ stopColor: COR, stopOpacity: 0.3 }} />
              <stop offset="1" style={{ stopColor: COR, stopOpacity: 0 }} />
            </linearGradient>
          </defs>
          {[0.25, 0.5, 0.75].map((f) => (
            <line
              key={f}
              x1={0}
              x2={L}
              y1={A * f}
              y2={A * f}
              vectorEffect="non-scaling-stroke"
              strokeDasharray="1 5"
              style={{ stroke: "var(--border)" }}
            />
          ))}
          <path d={`${la} L ${L} ${A} L 0 ${A} Z`} fill={`url(#${id})`} />
          <path
            d={lb}
            fill="none"
            strokeWidth={1.5}
            strokeDasharray="4 5"
            vectorEffect="non-scaling-stroke"
            style={{ stroke: "var(--muted-foreground)" }}
          />
          <path
            d={la}
            fill="none"
            strokeWidth={2.5}
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
            style={{ stroke: "var(--bt-linha)" }}
          />
        </svg>
        {em != null && (
          <span
            aria-hidden
            className="pointer-events-none absolute inset-y-0 w-px bg-foreground/25"
            style={{ left: `${(x / L) * 100}%` }}
          />
        )}
        <span
          aria-hidden
          className="pointer-events-none absolute size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-card"
          style={{ left: `${(x / L) * 100}%`, top: `${(y / A) * 100}%`, background: "var(--bt-linha)" }}
        />
      </div>
      <div className="mt-3 flex justify-between font-mono text-[11px] text-muted-foreground" aria-hidden>
        {marcas.map((m) => (
          <span key={m}>{dataCurta(m as string)}</span>
        ))}
      </div>
    </Bloco>
  );
}

/* Barra dividida: sistemas por área */
function Areas({ sistemas }: { sistemas: SistemaPainel[] }) {
  const montado = useMontado();
  const [em, setEm] = React.useState<number | null>(null);
  const por = new Map<string, number>();
  for (const s of sistemas) por.set(s.area, (por.get(s.area) ?? 0) + 1);
  const todas = [...por].sort((a, b) => b[1] - a[1]);
  const lista =
    todas.length > 6
      ? [...todas.slice(0, 5), ["Outras", soma(todas.slice(5).map(([, n]) => ({ n })))] as [string, number]]
      : todas;
  return (
    <Bloco titulo="Sistemas por área">
      <p className="font-mono font-semibold text-[22px] tabular-nums">
        {todas.length} {todas.length === 1 ? "área" : "áreas"}
      </p>
      <div className="mt-3 flex h-9 gap-1" onPointerLeave={() => setEm(null)} aria-hidden>
        {lista.map(([a, n], i) => (
          <span
            key={a}
            onPointerEnter={() => setEm(i)}
            className="rounded-[8px] motion-reduce:transition-none"
            style={{
              flexBasis: `${((montado ? n : 1) / (montado ? sistemas.length : lista.length)) * 100}%`,
              background: PALETA[i % PALETA.length],
              opacity: em == null || em === i ? 1 : 0.3,
              transition: `flex-basis 1000ms ${CURVA}, opacity 200ms ease`,
            }}
          />
        ))}
      </div>
      <ul className="mt-4 grid gap-y-1.5 text-[13px]">
        {lista.map(([a, n], i) => (
          <li
            key={a}
            className="flex items-center justify-between gap-2"
            onPointerEnter={() => setEm(i)}
            onPointerLeave={() => setEm(null)}
          >
            <span className="flex min-w-0 items-center gap-2">
              <span
                className="size-2 shrink-0 rounded-full"
                style={{ background: PALETA[i % PALETA.length] }}
                aria-hidden
              />
              <span className="truncate">{a}</span>
            </span>
            <span className="font-mono text-muted-foreground tabular-nums">{n}</span>
          </li>
        ))}
      </ul>
    </Bloco>
  );
}

/* Bloco cheio: assinaturas */
function Assinaturas({ t, total }: { t: Painel["totais"]; total: number }) {
  const linhas: [string, string][] = [
    ["Em teste", n0(t.teste)],
    ["Canceladas", n0(t.canceladas)],
    ["Com atraso", n0(t.atrasadas)],
    ["Cadastros na Stripe", n0(t.cadastrados)],
    ["Recebido até hoje", brl(t.recebido)],
    ["Receita por ano", brl(t.arr)],
  ];
  return (
    <section
      className="relative flex min-w-0 flex-col overflow-hidden rounded-[26px] p-5 lg:row-span-2"
      style={{ background: COR, color: "var(--bt-sobre)" }}
    >
      <h2 className="font-semibold text-[13px] opacity-80">Assinaturas</h2>
      <p className="mt-4 font-mono font-semibold text-[56px] tabular-nums leading-none tracking-[-0.05em]">
        {n0(t.ativas)}
      </p>
      <p className="mt-1.5 font-medium text-[13px] opacity-80">
        {t.ativas === 1 ? "cliente pagando agora" : "clientes pagando agora"}
      </p>
      <div className="mt-5 rounded-2xl bg-black/10 p-3">
        <p className="flex justify-between font-semibold text-[12px]">
          <span className="opacity-80">Sistemas com cliente pagante</span>
          <span className="font-mono tabular-nums">
            {t.pagantes}/{total}
          </span>
        </p>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-black/15">
          <div
            className="h-full rounded-full"
            style={{ width: `${total ? (t.pagantes / total) * 100 : 0}%`, background: "var(--bt-sobre)" }}
          />
        </div>
      </div>
      <dl className="mt-4 flex-1 divide-y divide-black/10 text-[13px]">
        {linhas.map(([k, v]) => (
          <div key={k} className="flex items-center justify-between gap-3 py-2">
            <dt className="opacity-80">{k}</dt>
            <dd className="font-mono font-semibold tabular-nums">{v}</dd>
          </div>
        ))}
      </dl>
      <Link
        href="/dashboard/finance"
        className="mt-3 inline-flex min-h-11 items-center justify-center gap-1 rounded-full font-semibold text-[13px] transition-opacity hover:opacity-90"
        style={{ background: "var(--bt-sobre)", color: "var(--bt-cor)" }}
      >
        Ver financeiro <ArrowUpRight className="size-4" aria-hidden />
      </Link>
    </section>
  );
}

/* Régua: do mais rápido ao mais lento */
function Resposta({ sistemas }: { sistemas: SistemaPainel[] }) {
  const lista = sistemas
    .filter((s) => s.estado.ms != null)
    .map((s) => ({ slug: s.slug, nome: s.nome, ms: s.estado.ms as number }))
    .sort((a, b) => a.ms - b.ms);
  const teto = Math.max(500, ...lista.map((s) => s.ms));
  const meio = lista[Math.floor(lista.length / 2)];
  return (
    <Bloco titulo="Tempo de resposta">
      {meio ? (
        <>
          <p className="font-mono font-semibold text-[22px] tabular-nums">
            {n0(meio.ms)} ms{" "}
            <span className="font-normal font-sans text-[12px] text-muted-foreground">no meio da fila</span>
          </p>
          <div className="relative mt-5 h-9 rounded-[10px] bg-muted" aria-hidden>
            {lista.map((s) => (
              <span
                key={s.slug}
                title={`${s.nome}: ${n0(s.ms)} ms`}
                className="absolute inset-y-1.5 w-[3px] -translate-x-1/2 rounded-full"
                style={{ left: `${3 + (s.ms / teto) * 94}%`, background: s.ms > 800 ? COR2 : "var(--bt-linha)" }}
              />
            ))}
          </div>
          <div className="mt-1.5 flex justify-between font-mono text-[11px] text-muted-foreground" aria-hidden>
            <span>0</span>
            <span>{n0(teto)} ms</span>
          </div>
          <dl className="mt-3 space-y-1.5 text-[13px]">
            {[
              ["Mais rápido", lista[0]],
              ["Mais lento", lista.at(-1)],
            ].map(([k, s]) => (
              <div key={k as string} className="flex justify-between gap-2">
                <dt className="shrink-0 text-muted-foreground">{k as string}</dt>
                <dd className="truncate">
                  {(s as (typeof lista)[0]).nome}{" "}
                  <span className="font-mono text-muted-foreground tabular-nums">
                    {n0((s as (typeof lista)[0]).ms)}
                  </span>
                </dd>
              </div>
            ))}
          </dl>
        </>
      ) : (
        <p className="text-muted-foreground text-sm">Sem medições ainda.</p>
      )}
    </Bloco>
  );
}

/* Fluxo de barras: cada coluna é uma hora ou medição de cada sistema */
function Batimento({ sistemas }: { sistemas: SistemaPainel[] }) {
  const linhas = sistemas.filter((s) => (s.estado.barras?.length ?? 0) > 0);
  const ruins = linhas.reduce((t, s) => t + (s.estado.barras ?? []).filter(([ok]) => !ok).length, 0);
  const total = linhas.reduce((t, s) => t + (s.estado.barras?.length ?? 0), 0);
  const colunas = Math.max(0, ...linhas.map((s) => s.estado.barras?.length ?? 0));
  const topo = Math.max(1, ...linhas.flatMap((s) => (s.estado.barras ?? []).map(([, ms]) => Math.min(ms ?? 0, 1500))));
  return (
    <Bloco titulo={`Últimas ${colunas} medições`} className="sm:col-span-2">
      <div className="flex min-h-[96px] flex-1 items-end gap-1" aria-hidden>
        {Array.from({ length: colunas }, (_, i) => {
          const col = linhas.map((s) => s.estado.barras?.[i]).filter((x): x is [number, number | null] => !!x);
          const ms = media(col.map(([, v]) => Math.min(v ?? 0, 1500))) ?? 0;
          const falhou = col.some(([ok]) => !ok);
          return (
            <span
              // biome-ignore lint/suspicious/noArrayIndexKey: posição fixa no tempo, a lista não muda de ordem
              key={i}
              title={`Média de ${n0(ms)} ms${falhou ? ", com falha" : ""}`}
              className="flex-1 rounded-[5px]"
              style={{
                height: `${14 + (ms / topo) * 86}%`,
                background: falhou ? COR2 : COR,
                opacity: 0.45 + (i / colunas) * 0.55,
              }}
            />
          );
        })}
      </div>
      <p className="mt-3 text-[13px] text-muted-foreground">
        {total
          ? `Tempo médio de ${linhas.length} sistemas a cada verificação. ${ruins ? `${n0(ruins)} de ${n0(total)} falharam.` : `Nenhuma das ${n0(total)} verificações falhou.`}`
          : "O monitor ainda não mediu seus sistemas."}
      </p>
    </Bloco>
  );
}

function Atencao({ alertas }: { alertas: Alerta[] }) {
  const [tudo, setTudo] = React.useState(false);
  const lista = tudo ? alertas : alertas.slice(0, 4);
  return (
    <Bloco
      titulo="Precisa de atenção"
      className="sm:col-span-2"
      acao={<span className="font-mono text-[12px] text-muted-foreground tabular-nums">{alertas.length}</span>}
    >
      {alertas.length === 0 ? (
        <p className="flex flex-1 items-center gap-2 text-sm">
          <CircleCheck className="size-4 text-[color:var(--bt-tinta)]" aria-hidden /> Nada fora do lugar agora.
        </p>
      ) : (
        <ul className="-mx-2">
          {lista.map((a) => (
            <li key={a.id}>
              <Link
                href={a.href}
                className="flex min-h-11 items-center gap-3 rounded-xl px-2 py-1.5 outline-hidden transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
              >
                {a.tom === "ruim" ? (
                  <CircleAlert className="size-4 shrink-0 text-destructive" aria-label="Problema" />
                ) : (
                  <TriangleAlert className="size-4 shrink-0 text-amber-600 dark:text-amber-400" aria-label="Atenção" />
                )}
                <span className="min-w-0 flex-1 truncate font-medium text-sm">{a.titulo}</span>
                <span className="shrink-0 text-[13px] text-muted-foreground max-sm:hidden">{a.detalhe}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {alertas.length > 4 && (
        <button
          type="button"
          onClick={() => setTudo(!tudo)}
          className="mt-1 min-h-9 self-start text-[13px] text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
        >
          {tudo ? "Mostrar menos" : `Mostrar os ${alertas.length}`}
        </button>
      )}
    </Bloco>
  );
}

export function Bento({ painel }: { painel: Painel }) {
  if (!painel.sistemas.length)
    return (
      <div className="bento">
        <Bloco className="items-start gap-3 p-8">
          <h1 className="font-semibold text-[28px] tracking-[-0.03em]">Cadastre seu primeiro sistema</h1>
          <p className="max-w-prose text-muted-foreground">
            Com um sistema cadastrado, esta tela mostra disponibilidade, visitas e assinaturas dele.
          </p>
          <Link
            href="/dashboard/products?novo=1"
            className="inline-flex min-h-11 items-center rounded-full bg-foreground px-5 font-medium text-background text-sm"
          >
            Cadastrar sistema
          </Link>
        </Bloco>
      </div>
    );
  return (
    <div className="bento grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <Abertura p={painel} />
      <Leque sistemas={painel.sistemas} />
      <MeiaLua sistemas={painel.sistemas} />
      <Visitas dias={painel.visitas} />
      <Areas sistemas={painel.sistemas} />
      <Assinaturas t={painel.totais} total={painel.sistemas.length} />
      <Resposta sistemas={painel.sistemas} />
      <Batimento sistemas={painel.sistemas} />
      <Atencao alertas={painel.alertas} />
    </div>
  );
}
