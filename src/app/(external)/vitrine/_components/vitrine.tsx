"use client";

import * as React from "react";

import Link from "next/link";
import { useRouter } from "next/navigation";

import { LayoutGrid, List, Search, SlidersHorizontal, X } from "lucide-react";

import {
  type Ciclo,
  combina,
  diasSSL,
  haQuanto,
  menorPreco,
  ORDENS,
  type Ordem,
  ordenar,
  porcento,
  reais,
  type Sistema,
} from "@/lib/vitrine";

import { Rodape, Topo } from "./moldura";
import { Cartao, copiar, Icone, Preco, Situacao, tomNota } from "./pecas";

import "@fontsource-variable/geist";
import "@fontsource-variable/geist-mono";
import "./vitrine.css";

type Filtros = {
  q: string;
  area: string;
  acesso: "" | "aberto" | "convite";
  ate: number;
  fav: boolean;
  ordem: Ordem;
  ciclo: Ciclo;
  modo: "cartoes" | "lista";
};
const PADRAO: Filtros = {
  q: "",
  area: "",
  acesso: "",
  ate: 0,
  fav: false,
  ordem: "destaque",
  ciclo: "mensal",
  modo: "cartoes",
};
const FAIXAS = [0, 20, 50, 100];
const MAX = 3;

function lerURL(): { f: Filtros; comparar: string[] } {
  const p = new URLSearchParams(window.location.search);
  const f: Filtros = { ...PADRAO, q: p.get("q") ?? "", area: p.get("area") ?? "", fav: p.get("favoritos") === "1" };
  const acesso = p.get("acesso");
  if (acesso === "aberto" || acesso === "convite") f.acesso = acesso;
  if (FAIXAS.includes(Number(p.get("ate")))) f.ate = Number(p.get("ate"));
  const ordem = p.get("ordem");
  if (ordem && ordem in ORDENS) f.ordem = ordem as Ordem;
  if (p.get("ciclo") === "anual") f.ciclo = "anual";
  if (p.get("modo") === "lista") f.modo = "lista";
  return { f, comparar: (p.get("comparar") ?? "").split(",").filter(Boolean).slice(0, MAX) };
}

function gravarURL(f: Filtros, comparar: string[]) {
  const p = new URLSearchParams();
  if (f.q) p.set("q", f.q);
  if (f.area) p.set("area", f.area);
  if (f.acesso) p.set("acesso", f.acesso);
  if (f.ate) p.set("ate", String(f.ate));
  if (f.fav) p.set("favoritos", "1");
  if (f.ordem !== PADRAO.ordem) p.set("ordem", f.ordem);
  if (f.ciclo !== PADRAO.ciclo) p.set("ciclo", f.ciclo);
  if (f.modo !== PADRAO.modo) p.set("modo", f.modo);
  if (comparar.length) p.set("comparar", comparar.join(","));
  const t = p.toString();
  window.history.replaceState(null, "", `${window.location.pathname}${t ? `?${t}` : ""}${window.location.hash}`);
}

function useFavoritos() {
  const [lista, setLista] = React.useState<string[]>([]);
  React.useEffect(() => {
    try {
      const v = JSON.parse(localStorage.getItem("vitrine-favoritos") ?? "[]");
      if (Array.isArray(v)) setLista(v.filter((x) => typeof x === "string"));
    } catch {
      /* começa vazio */
    }
  }, []);
  const alternar = (slug: string) => {
    const nova = lista.includes(slug) ? lista.filter((x) => x !== slug) : [...lista, slug];
    setLista(nova);
    try {
      localStorage.setItem("vitrine-favoritos", JSON.stringify(nova));
    } catch {
      /* vale só nesta visita */
    }
  };
  return [lista, alternar] as const;
}

const mediana = (l: number[]) => (l.length ? [...l].sort((a, b) => a - b)[Math.floor(l.length / 2)] : null);

function Comparacao({
  itens,
  ciclo,
  agora,
  fechar,
}: {
  itens: Sistema[];
  ciclo: Ciclo;
  agora: number;
  fechar: () => void;
}) {
  const ref = React.useRef<HTMLDialogElement>(null);
  React.useEffect(() => {
    ref.current?.showModal();
  }, []);
  const linhas: [string, (s: Sistema) => React.ReactNode][] = [
    ["Situação", (s) => <Situacao key={s.slug} s={s} />],
    ["Área", (s) => s.area],
    ["Preço", (s) => <Preco key={s.slug} s={s} ciclo={ciclo} />],
    ["Planos", (s) => (s.planos.length ? s.planos.map((p) => p.nome).join(", ") : "Não publicados")],
    ["Acesso", (s) => (s.convite ? "Conta por convite" : "Aberto no site")],
    [
      "O que faz",
      (s) => (
        <ul key={s.slug}>
          {s.recursos.map((r) => (
            <li key={r}>{r}</li>
          ))}
        </ul>
      ),
    ],
    ["No ar em 30 dias", (s) => porcento(s.estado.up30, 2)],
    ["Resposta agora", (s) => (s.estado.ms == null ? "Sem dado" : `${s.estado.ms} ms`)],
    ["Certificado", (s) => (diasSSL(s, agora) == null ? "Sem dado" : `${diasSSL(s, agora)} dias`)],
    ["Nota técnica", (s) => s.estado.nota ?? "Sem dado"],
  ];
  return (
    <dialog ref={ref} className="vt-dlg" onClose={fechar} aria-label="Comparação de sistemas">
      <header>
        <h2>Lado a lado</h2>
        <button
          type="button"
          className="vt-bt linha"
          onClick={() => copiar(window.location.href, "Link da comparação copiado")}
        >
          Copiar link
        </button>
        <button type="button" className="vt-b" onClick={() => ref.current?.close()} aria-label="Fechar comparação">
          <X />
        </button>
      </header>
      <div className="vt-rola">
        <table>
          <thead>
            <tr>
              <th scope="col">
                <span className="sr-only">Item</span>
              </th>
              {itens.map((s) => (
                <th key={s.slug} scope="col">
                  <Icone s={s} />
                  <Link href={`/vitrine/${s.slug}`}>{s.nome}</Link>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {linhas.map(([rotulo, valor]) => (
              <tr key={rotulo}>
                <th scope="row">{rotulo}</th>
                {itens.map((s) => (
                  <td key={s.slug}>{valor(s)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </dialog>
  );
}

export function Vitrine({
  sistemas,
  agora: agoraInicial,
  falhou = false,
  dono,
}: {
  sistemas: Sistema[];
  agora: number;
  falhou?: boolean;
  dono?: string;
}) {
  const router = useRouter();
  const [f, setF] = React.useState<Filtros>(PADRAO);
  const [comparar, setComparar] = React.useState<string[]>([]);
  const [aberta, setAberta] = React.useState(false);
  const [pronta, setPronta] = React.useState(false);
  const [filtrosAbertos, setFiltrosAbertos] = React.useState(false);
  const [agora, setAgora] = React.useState(agoraInicial);
  const [favoritos, favoritar] = useFavoritos();
  const campo = React.useRef<HTMLInputElement>(null);
  const muda = (p: Partial<Filtros>) => setF((a) => ({ ...a, ...p }));

  // biome-ignore lint/correctness/useExhaustiveDependencies: a URL é lida uma vez, na chegada
  React.useEffect(() => {
    const u = lerURL();
    const existe = u.comparar.filter((x) => sistemas.some((s) => s.slug === x));
    setF(u.f);
    setComparar(existe);
    setAberta(existe.length > 1);
    setPronta(true);
  }, []);
  React.useEffect(() => {
    if (pronta) gravarURL(f, comparar);
  }, [f, comparar, pronta]);
  // O relógio anda a cada minuto; os dados do servidor voltam a cada cinco.
  React.useEffect(() => {
    const r = setInterval(() => setAgora(Date.now()), 60_000);
    const d = setInterval(() => document.visibilityState === "visible" && router.refresh(), 300_000);
    return () => {
      clearInterval(r);
      clearInterval(d);
    };
  }, [router]);
  React.useEffect(() => {
    const t = (e: KeyboardEvent) => {
      const alvo = e.target as HTMLElement;
      if (e.key !== "/" || e.metaKey || e.ctrlKey || /input|textarea|select/i.test(alvo.tagName)) return;
      e.preventDefault();
      campo.current?.focus();
    };
    window.addEventListener("keydown", t);
    return () => window.removeEventListener("keydown", t);
  }, []);

  const semArea = sistemas.filter((s) => {
    if (f.q.trim() && !combina(s, f.q)) return false;
    if (f.acesso && (f.acesso === "convite") !== s.convite) return false;
    if (f.fav && !favoritos.includes(s.slug)) return false;
    const preco = menorPreco(s, f.ciclo);
    return !f.ate || (preco != null && preco <= f.ate);
  });
  const areas = [...new Set(sistemas.map((s) => s.area))].sort((a, b) => a.localeCompare(b, "pt-BR"));
  const lista = ordenar(
    semArea.filter((s) => !f.area || s.area === f.area),
    f.ordem,
    f.ciclo,
  );
  const escolhidos = comparar.map((x) => sistemas.find((s) => s.slug === x)).filter((s): s is Sistema => !!s);
  const filtrando = !!(f.q || f.area || f.acesso || f.ate || f.fav);

  const monitorados = sistemas.filter((s) => s.estado.online != null);
  const noAr = monitorados.filter((s) => s.estado.online).length;
  const ups = sistemas.map((s) => s.estado.up24).filter((x): x is number => x != null);
  const med = mediana(sistemas.map((s) => s.estado.ms).filter((x): x is number => x != null));
  const ultima =
    sistemas
      .map((s) => s.estado.em ?? "")
      .sort()
      .at(-1) ?? "";

  const alternarComparar = (slug: string) =>
    setComparar((a) =>
      a.includes(slug) ? a.filter((x) => x !== slug) : a.length >= MAX ? [...a.slice(1), slug] : [...a, slug],
    );

  return (
    <div className="vt">
      <Topo />
      <main>
        <section className="vt-larg vt-abre">
          <div>
            <h1>{dono ? `Sistemas de ${dono}` : "Escolha o sistema, veja se está no ar e entre"}</h1>
            <p>
              {sistemas.length} sistemas prontos para uso em {areas.length} áreas, com preço em reais e o estado de cada
              um medido o dia inteiro.
            </p>
            <label className="vt-busca">
              <Search aria-hidden="true" />
              <span className="sr-only">Buscar sistema</span>
              <input
                ref={campo}
                type="search"
                value={f.q}
                placeholder="Do que você precisa? Ex.: agenda, extrato, contrato"
                onChange={(e) => muda({ q: e.target.value })}
              />
              <kbd title="Atalho do teclado">/</kbd>
            </label>
          </div>
          <div className="vt-quadro" id="operacao">
            <div className="vt-quadro-topo">
              <b>Operação agora</b>
              <span>{ultima ? `lido ${haQuanto(ultima, agora)}` : "sem leitura"}</span>
            </div>
            <ul className="vt-mosaico">
              {sistemas.map((s) => (
                <li key={s.slug}>
                  <Link
                    href={`/vitrine/${s.slug}`}
                    title={`${s.nome}: ${s.estado.online ? `no ar, ${s.estado.ms} ms` : s.estado.online == null ? "sem monitor" : "fora do ar"}`}
                    className={s.estado.online === false ? "ruim" : s.estado.online ? "ok" : ""}
                  >
                    <Icone s={s} />
                    <span className="sr-only">{s.nome}</span>
                  </Link>
                </li>
              ))}
            </ul>
            <dl className="vt-numeros">
              <div>
                <dt>No ar</dt>
                <dd>
                  {noAr} de {monitorados.length}
                </dd>
              </div>
              <div>
                <dt>Últimas 24 h</dt>
                <dd>{ups.length ? porcento(ups.reduce((a, b) => a + b, 0) / ups.length) : "sem dado"}</dd>
              </div>
              <div>
                <dt>Resposta típica</dt>
                <dd>{med == null ? "sem dado" : `${med} ms`}</dd>
              </div>
            </dl>
          </div>
        </section>

        <section className="vt-larg" id="catalogo" aria-label="Catálogo">
          <div className="vt-barra">
            <fieldset className="vt-areas" aria-label="Área">
              <button type="button" aria-pressed={!f.area} onClick={() => muda({ area: "" })}>
                Todas <span>{semArea.length}</span>
              </button>
              {areas.map((a) => {
                const n = semArea.filter((s) => s.area === a).length;
                return (
                  <button
                    key={a}
                    type="button"
                    aria-pressed={f.area === a}
                    disabled={!n && f.area !== a}
                    onClick={() => muda({ area: f.area === a ? "" : a })}
                  >
                    {a} <span>{n}</span>
                  </button>
                );
              })}
            </fieldset>
            <button
              type="button"
              className="vt-bt linha vt-abre-filtros"
              aria-expanded={filtrosAbertos}
              onClick={() => setFiltrosAbertos(!filtrosAbertos)}
            >
              <SlidersHorizontal /> Filtros
            </button>
            <div className={`vt-filtros ${filtrosAbertos ? "aberto" : ""}`}>
              <label>
                <span>Acesso</span>
                <select value={f.acesso} onChange={(e) => muda({ acesso: e.target.value as Filtros["acesso"] })}>
                  <option value="">Qualquer um</option>
                  <option value="aberto">Aberto no site</option>
                  <option value="convite">Por convite</option>
                </select>
              </label>
              <label>
                <span>Preço por mês</span>
                <select value={f.ate} onChange={(e) => muda({ ate: Number(e.target.value) })}>
                  {FAIXAS.map((v) => (
                    <option key={v} value={v}>
                      {v ? `Até ${reais(v)}` : "Qualquer valor"}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                <span>Ordem</span>
                <select value={f.ordem} onChange={(e) => muda({ ordem: e.target.value as Ordem })}>
                  {Object.entries(ORDENS).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
              </label>
              <fieldset className="vt-alt" aria-label="Cobrança">
                {(["mensal", "anual"] as const).map((c) => (
                  <button key={c} type="button" aria-pressed={f.ciclo === c} onClick={() => muda({ ciclo: c })}>
                    {c === "mensal" ? "Mensal" : "Anual"}
                  </button>
                ))}
              </fieldset>
              <button type="button" className="vt-bt linha" aria-pressed={f.fav} onClick={() => muda({ fav: !f.fav })}>
                Favoritos {favoritos.length > 0 && <span className="n">{favoritos.length}</span>}
              </button>
              <fieldset className="vt-alt icones" aria-label="Modo de exibição">
                <button
                  type="button"
                  aria-pressed={f.modo === "cartoes"}
                  aria-label="Cartões"
                  onClick={() => muda({ modo: "cartoes" })}
                >
                  <LayoutGrid />
                </button>
                <button
                  type="button"
                  aria-pressed={f.modo === "lista"}
                  aria-label="Lista"
                  onClick={() => muda({ modo: "lista" })}
                >
                  <List />
                </button>
              </fieldset>
            </div>
          </div>

          <p className="vt-conta" aria-live="polite">
            {lista.length === 1 ? "1 sistema" : `${lista.length} sistemas`}
            {filtrando && (
              <button type="button" onClick={() => setF({ ...PADRAO, modo: f.modo, ciclo: f.ciclo, ordem: f.ordem })}>
                Limpar filtros
              </button>
            )}
          </p>

          {lista.length === 0 ? (
            <div className="vt-vazio">
              <b>
                {falhou
                  ? "Não deu para carregar os sistemas agora."
                  : f.fav && !favoritos.length
                    ? "Você ainda não guardou favoritos."
                    : "Nenhum sistema com esses filtros."}
              </b>
              <p>
                {falhou
                  ? "Tente de novo em alguns minutos."
                  : f.fav && !favoritos.length
                    ? "Toque na estrela de um cartão para guardar aqui."
                    : "Tente outra palavra ou limpe os filtros."}
              </p>
              {falhou && (
                <button type="button" className="vt-bt" onClick={() => router.refresh()}>
                  Tentar de novo
                </button>
              )}
            </div>
          ) : f.modo === "cartoes" ? (
            <div className="vt-grade">
              {lista.map((s) => (
                <Cartao
                  key={s.slug}
                  s={s}
                  ciclo={f.ciclo}
                  agora={agora}
                  favorito={favoritos.includes(s.slug)}
                  comparando={comparar.includes(s.slug)}
                  aoFavoritar={() => favoritar(s.slug)}
                  aoComparar={() => alternarComparar(s.slug)}
                />
              ))}
            </div>
          ) : (
            <div className="vt-rola vt-lista">
              <table>
                <thead>
                  <tr>
                    <th scope="col">Sistema</th>
                    <th scope="col">Situação</th>
                    <th scope="col">Área</th>
                    <th scope="col">Preço</th>
                    <th scope="col">24 h</th>
                    <th scope="col">Resposta</th>
                    <th scope="col">Nota</th>
                    <th scope="col">Comparar</th>
                  </tr>
                </thead>
                <tbody>
                  {lista.map((s) => (
                    <tr key={s.slug}>
                      <th scope="row">
                        <Icone s={s} />
                        <span>
                          <Link href={`/vitrine/${s.slug}`}>{s.nome}</Link>
                          <a href={s.url} target="_blank" rel="noopener noreferrer" className="mono">
                            {s.host}
                          </a>
                        </span>
                      </th>
                      <td>
                        <Situacao s={s} />
                      </td>
                      <td>{s.area}</td>
                      <td>
                        <Preco s={s} ciclo={f.ciclo} />
                      </td>
                      <td className="mono">{porcento(s.estado.up24)}</td>
                      <td className="mono">{s.estado.ms == null ? "sem dado" : `${s.estado.ms} ms`}</td>
                      <td className={`mono ${tomNota(s.estado.nota)}`}>{s.estado.nota ?? "sem dado"}</td>
                      <td>
                        <input
                          type="checkbox"
                          checked={comparar.includes(s.slug)}
                          onChange={() => alternarComparar(s.slug)}
                          aria-label={`Comparar ${s.nome}`}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
      <Rodape />

      {escolhidos.length > 0 && !aberta && (
        <section className="vt-comp" aria-label="Sistemas escolhidos para comparar">
          <ul>
            {escolhidos.map((s) => (
              <li key={s.slug}>
                <Icone s={s} />
                <span>{s.nome}</span>
                <button type="button" onClick={() => alternarComparar(s.slug)} aria-label={`Tirar ${s.nome}`}>
                  <X />
                </button>
              </li>
            ))}
          </ul>
          <button type="button" className="vt-bt" disabled={escolhidos.length < 2} onClick={() => setAberta(true)}>
            {escolhidos.length < 2 ? "Escolha mais um" : `Comparar ${escolhidos.length}`}
          </button>
        </section>
      )}
      {aberta && escolhidos.length > 1 && (
        <Comparacao itens={escolhidos} ciclo={f.ciclo} agora={agora} fechar={() => setAberta(false)} />
      )}
    </div>
  );
}
