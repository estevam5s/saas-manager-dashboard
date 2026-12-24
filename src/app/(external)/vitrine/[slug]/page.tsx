import Link from "next/link";
import { notFound } from "next/navigation";

import { ArrowLeft, ArrowUpRight, Check } from "lucide-react";
import type { Metadata } from "next";

import { createAdminClient } from "@/lib/supabase/server";
import { diasSSL, haQuanto, porcento, reais, type Sistema } from "@/lib/vitrine";
import { lerVitrine } from "@/lib/vitrine-server";

import { Compartilhar } from "../_components/compartilhar";
import { Rodape, Topo } from "../_components/moldura";
import { Barras, Icone, Preco, Previa, Situacao } from "../_components/pecas";

import "@fontsource-variable/geist";
import "@fontsource-variable/geist-mono";
import "../_components/vitrine.css";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

async function achar(slug: string) {
  const { sistemas } = await lerVitrine();
  return { s: sistemas.find((x) => x.slug === slug), sistemas };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const { s } = await achar(slug);
  if (!s) return { title: "Sistema não encontrado" };
  return {
    title: `${s.nome}: ${s.frase || s.area}`,
    description: s.descricao,
    alternates: { canonical: `/vitrine/${s.slug}` },
    openGraph: {
      title: s.nome,
      description: s.descricao,
      images: s.previa ? [{ url: s.previa, alt: s.nome }] : undefined,
    },
  };
}

function Dias({ s }: { s: Sistema }) {
  const dias = s.estado.dias;
  if (!dias.length) return <p className="vt-sub">O monitor ainda não tem histórico deste sistema.</p>;
  const tom = (up: number) => (up >= 99.5 ? "ok" : up >= 95 ? "atencao" : "ruim");
  const dia = (d: string) => d.split("-").reverse().slice(0, 2).join("/");
  return (
    <>
      <ol className="vt-dias">
        {dias.map(([d, up, ms]) => (
          <li key={d} className={tom(up)} title={`${dia(d)}: ${porcento(up)} no ar${ms ? `, ${ms} ms` : ""}`}>
            <span className="sr-only">{`${dia(d)}: ${porcento(up)}`}</span>
          </li>
        ))}
      </ol>
      <p className="vt-dias-pe">
        <span>{dia(dias[0][0])}</span>
        <span>{dias.length === 1 ? "1 dia medido" : `${dias.length} dias medidos`}</span>
        <span>{dia(dias[dias.length - 1][0])}</span>
      </p>
    </>
  );
}

export default async function PaginaSistema({ params }: Props) {
  const { slug } = await params;
  const { s, sistemas } = await achar(slug);
  if (!s) notFound();
  // Conta a visita sem segurar a página se o banco falhar.
  try {
    await createAdminClient().rpc("increment_saas_views", { p_slug: slug });
  } catch (e) {
    console.error("contagem de visita", e);
  }

  const agora = Date.now();
  const e = s.estado;
  const ssl = diasSSL(s, agora);
  const parecidos = [
    ...sistemas.filter((x) => x.area === s.area && x.slug !== s.slug),
    ...sistemas.filter((x) => x.area !== s.area),
  ].slice(0, 3);
  const medidas: [string, string][] = [
    ["No ar, 24 horas", porcento(e.up24)],
    ["No ar, 7 dias", porcento(e.up7, 2)],
    ["No ar, 30 dias", porcento(e.up30, 2)],
    ["Resposta agora", e.ms == null ? "sem dado" : `${e.ms} ms`],
    ["Certificado", ssl == null ? "sem dado" : `${ssl} dias`],
    ["Nota técnica", e.nota == null ? "sem dado" : `${e.nota} de 100`],
  ];
  return (
    <div className="vt">
      <Topo />
      <main className="vt-larg vt-det">
        <Link href="/vitrine" className="vt-volta">
          <ArrowLeft /> Todos os sistemas
        </Link>
        <div className="vt-det-topo">
          <div>
            <div className="vt-det-nome">
              <Icone s={s} classe="grande" />
              <div>
                <h1>{s.nome}</h1>
                <div className="vt-det-linha">
                  <Situacao s={s} />
                  <span>{s.area}</span>
                  {s.convite && <span>Conta por convite</span>}
                </div>
              </div>
            </div>
            {s.frase && <p className="vt-frase">{s.frase}</p>}
            <p className="vt-texto">{s.descricao}</p>
            <ul className="vt-rec">
              {s.recursos.map((r) => (
                <li key={r}>
                  <Check aria-hidden="true" /> {r}
                </li>
              ))}
            </ul>
            <div className="vt-acoes">
              <a href={s.url} target="_blank" rel="noopener noreferrer" className="vt-bt">
                Abrir {s.nome} <ArrowUpRight />
              </a>
              <Compartilhar nome={s.nome} />
              <Link href={`/vitrine?comparar=${s.slug},${parecidos[0]?.slug ?? ""}`} className="vt-bt linha">
                Comparar com {parecidos[0]?.nome}
              </Link>
            </div>
          </div>
          <a
            href={s.url}
            target="_blank"
            rel="noopener noreferrer"
            className="vt-cd vt-det-prev"
            aria-label={`Abrir o site do ${s.nome}`}
          >
            <Previa s={s} />
            <span className="mono">{s.host}</span>
          </a>
        </div>

        <section>
          <h2>Planos</h2>
          {s.planos.length ? (
            <div className="vt-rola">
              <table className="vt-planos">
                <thead>
                  <tr>
                    <th scope="col">Plano</th>
                    <th scope="col">Por mês</th>
                    <th scope="col">Por ano</th>
                    <th scope="col">Pagamento único</th>
                  </tr>
                </thead>
                <tbody>
                  {s.planos.map((p) => {
                    const poupa = p.mensal && p.anual ? Math.round((1 - p.anual / (p.mensal * 12)) * 100) : 0;
                    return (
                      <tr key={p.nome}>
                        <th scope="row">{p.nome}</th>
                        <td>{p.mensal ? reais(p.mensal) : <span className="nada">não tem</span>}</td>
                        <td>
                          {p.anual ? reais(p.anual) : <span className="nada">não tem</span>}
                          {poupa > 0 && <small>{poupa}% a menos</small>}
                        </td>
                        <td>{p.vitalicio ? reais(p.vitalicio) : <span className="nada">não tem</span>}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="vt-texto">
              {s.convite
                ? "As contas são criadas por convite. Peça a sua pela página de contato do sistema."
                : "Os planos deste sistema ficam no próprio site."}
            </p>
          )}
          {s.planos.length > 0 && s.convite && <p className="vt-sub">As contas novas são criadas por convite.</p>}
        </section>

        <section>
          <h2>Operação</h2>
          <dl className="vt-medidas">
            {medidas.map(([r, v]) => (
              <div key={r}>
                <dt>{r}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
          <Dias s={s} />
          <p className="vt-linha">
            <Barras s={s} />
            <span className="vt-sub">
              {e.em ? `Últimas 24 verificações, a mais recente ${haQuanto(e.em, agora)}` : "Sem leitura"}
            </span>
          </p>
        </section>

        <section>
          <h2>Veja também</h2>
          <ul className="vt-outros">
            {parecidos.map((x) => (
              <li key={x.slug}>
                <Icone s={x} />
                <div>
                  <Link href={`/vitrine/${x.slug}`} className="vt-cobre">
                    {x.nome}
                  </Link>
                  <p>{x.frase || x.area}</p>
                  <Preco s={x} ciclo="mensal" />
                </div>
              </li>
            ))}
          </ul>
        </section>
      </main>
      <Rodape />
    </div>
  );
}
