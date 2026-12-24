"use client";

import * as React from "react";

import Link from "next/link";

import { ArrowUpRight, Check, Copy, Scale, Star } from "lucide-react";
import { toast } from "sonner";

import { type Ciclo, diasSSL, haQuanto, menorPreco, porcento, reais, type Sistema } from "@/lib/vitrine";

export function Icone({ s, classe = "" }: { s: Sistema; classe?: string }) {
  const [falhou, setFalhou] = React.useState(false);
  return (
    <span className={`vt-ico ${classe}`} aria-hidden="true">
      {s.icone && !falhou ? (
        // biome-ignore lint/performance/noImgElement: ícone já pequeno, servido pelo Supabase
        <img src={s.icone} alt="" loading="lazy" onError={() => setFalhou(true)} />
      ) : (
        s.nome.slice(0, 1)
      )}
    </span>
  );
}

/** Captura do site: ao passar o mouse, a página rola até o fim da imagem. */
export function Previa({ s }: { s: Sistema }) {
  const img = React.useRef<HTMLImageElement>(null);
  const [falhou, setFalhou] = React.useState(false);
  const medir = React.useCallback(() => {
    const i = img.current;
    const caixa = i?.parentElement;
    if (!i?.naturalWidth || !caixa) return;
    const sobra = Math.max(0, (i.naturalHeight / i.naturalWidth) * caixa.clientWidth - caixa.clientHeight);
    caixa.style.setProperty("--sobra", `${-sobra}px`);
    caixa.style.setProperty("--tempo", `${Math.min(6, Math.max(1.2, sobra / 260))}s`);
  }, []);
  React.useEffect(() => {
    medir();
    window.addEventListener("resize", medir);
    return () => window.removeEventListener("resize", medir);
  }, [medir]);
  return (
    <div className="vt-prev">
      {s.previa && !falhou ? (
        // biome-ignore lint/performance/noImgElement: a captura rola dentro da moldura, o next/image não ajuda aqui
        <img
          ref={img}
          src={s.previa}
          alt={`Página inicial de ${s.nome}`}
          loading="lazy"
          decoding="async"
          onLoad={medir}
          onError={() => setFalhou(true)}
        />
      ) : (
        <div className="vt-prev-vazia">
          <Icone s={s} classe="grande" />
          <span>{s.host}</span>
        </div>
      )}
    </div>
  );
}

export function Situacao({ s }: { s: Sistema }) {
  const o = s.estado.online;
  return (
    <span className={`vt-st ${o == null ? "" : o ? "ok" : "ruim"}`}>
      <i />
      {o == null ? "Sem monitor" : o ? "Online" : "Fora do ar"}
    </span>
  );
}

export function Barras({ s }: { s: Sistema }) {
  const max = Math.max(200, ...s.estado.barras.map(([, ms]) => ms ?? 0));
  return (
    <span className="vt-barras" aria-hidden="true" title="Últimas 24 verificações">
      {s.estado.barras.map(([ok, ms], i) => (
        <i
          // biome-ignore lint/suspicious/noArrayIndexKey: a posição é a própria identidade da barra
          key={i}
          className={ok ? "" : "ruim"}
          style={{ height: ok ? Math.max(3, Math.round(((ms ?? 0) / max) * 18)) : 18 }}
        />
      ))}
    </span>
  );
}

export async function copiar(texto: string, aviso = "Endereço copiado") {
  try {
    await navigator.clipboard.writeText(texto);
    toast.success(aviso);
  } catch {
    toast.error("O navegador não deixou copiar");
  }
}

export const tomNota = (n: number | null) => (n == null ? "" : n >= 80 ? "ok" : n >= 50 ? "atencao" : "ruim");
export const tomUp = (n: number | null) => (n == null ? "" : n >= 99.5 ? "ok" : n >= 95 ? "atencao" : "ruim");

export function Preco({ s, ciclo }: { s: Sistema; ciclo: Ciclo }) {
  const v = menorPreco(s, ciclo);
  if (v == null) return <span className="vt-preco">{s.convite ? "Acesso por convite" : "Veja no site"}</span>;
  return (
    <span className="vt-preco">
      desde <b>{reais(v)}</b>/mês
    </span>
  );
}

export function Cartao({
  s,
  ciclo,
  agora,
  favorito,
  comparando,
  aoFavoritar,
  aoComparar,
}: {
  s: Sistema;
  ciclo: Ciclo;
  agora: number;
  favorito: boolean;
  comparando: boolean;
  aoFavoritar: () => void;
  aoComparar: () => void;
}) {
  const e = s.estado;
  const d = diasSSL(s, agora);
  const dados: [string, string, string][] = [
    ["24 h", porcento(e.up24), tomUp(e.up24)],
    ["Resposta", e.ms == null ? "sem dado" : `${e.ms} ms`, ""],
    ["SSL", d == null ? "sem dado" : `${d} d`, d != null && d < 21 ? "atencao" : ""],
    ["Nota", e.nota == null ? "sem dado" : String(e.nota), tomNota(e.nota)],
  ];
  return (
    <article className={`vt-cd ${e.online === false ? "fora" : ""} ${comparando ? "escolhido" : ""}`}>
      <div className="vt-topo">
        <Previa s={s} />
        <Situacao s={s} />
        <button
          type="button"
          className={`vt-fav ${favorito ? "sim" : ""}`}
          aria-pressed={favorito}
          aria-label={favorito ? `Tirar ${s.nome} dos favoritos` : `Guardar ${s.nome} nos favoritos`}
          title={favorito ? "Tirar dos favoritos" : "Guardar nos favoritos"}
          onClick={aoFavoritar}
        >
          <Star />
        </button>
      </div>
      <div className="vt-corpo">
        <div className="vt-nome">
          <Icone s={s} />
          <div>
            <h3>
              <Link href={`/vitrine/${s.slug}`} className="vt-cobre">
                {s.nome}
              </Link>
            </h3>
            <a href={s.url} target="_blank" rel="noopener noreferrer" className="mono">
              {s.host}
            </a>
          </div>
        </div>
        <p className="vt-desc">{s.descricao}</p>
        <div className="vt-tags">
          <span>{s.area}</span>
          {e.estagio && (
            <span className={e.estagio === "ativo" ? "ok" : ""}>{e.estagio === "ativo" ? "Ativo" : e.estagio}</span>
          )}
          {e.hospedagem && <span>{e.hospedagem}</span>}
          {s.convite && <span className="atencao">Por convite</span>}
        </div>
        <dl className="vt-dados">
          {dados.map(([r, v, t]) => (
            <div key={r} className={t}>
              <dt>{r}</dt>
              <dd className={v === "sem dado" ? "nada" : ""}>{v}</dd>
            </div>
          ))}
        </dl>
        <div className="vt-linha">
          <Barras s={s} />
          <span className="vt-sub">{e.em ? `verificado ${haQuanto(e.em, agora)}` : ""}</span>
        </div>
        <div className="vt-pe">
          <Preco s={s} ciclo={ciclo} />
          <button
            type="button"
            className={`vt-b ${comparando ? "sim" : ""}`}
            aria-pressed={comparando}
            aria-label={comparando ? `Tirar ${s.nome} da comparação` : `Comparar ${s.nome}`}
            title={comparando ? "Tirar da comparação" : "Comparar"}
            onClick={aoComparar}
          >
            {comparando ? <Check /> : <Scale />}
          </button>
          <button
            type="button"
            className="vt-b"
            aria-label={`Copiar o endereço de ${s.nome}`}
            title="Copiar endereço"
            onClick={() => copiar(s.url)}
          >
            <Copy />
          </button>
          <a
            className="vt-b"
            href={s.url}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Abrir ${s.nome} em outra aba`}
            title="Abrir o site"
          >
            <ArrowUpRight />
          </a>
        </div>
      </div>
    </article>
  );
}
