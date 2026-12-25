import { notFound } from "next/navigation";

import type { Metadata } from "next";

import { AberturaLegal, DocumentoLegal } from "@/app/(external)/legal/_components/documentos";
import { Rodape, Topo } from "@/app/(external)/vitrine/_components/moldura";
import { docLegal, LEGAL } from "@/lib/legal";
import "@/app/(external)/vitrine/_components/vitrine.css";

type P = { params: Promise<{ slug: string }> };
export const generateStaticParams = () => LEGAL.map((d) => ({ slug: d.slug }));
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const d = docLegal((await params).slug);
  return d
    ? {
        title: d.titulo,
        description: d.resumo,
        alternates: { canonical: `/legal/${d.slug}` },
        openGraph: {
          title: d.titulo,
          description: d.resumo,
          url: `/legal/${d.slug}`,
          type: "article",
          images: ["/compartilhar.png"],
        },
      }
    : { title: "Página não encontrada", robots: { index: false } };
}

export default async function Pagina({ params }: P) {
  const d = docLegal((await params).slug);
  if (!d) notFound();
  return (
    <div className="vt">
      <Topo />
      <main>
        <AberturaLegal titulo={d.titulo} texto={d.resumo} />
        <DocumentoLegal d={d} />
      </main>
      <Rodape />
    </div>
  );
}
