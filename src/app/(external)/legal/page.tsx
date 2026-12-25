import type { Metadata } from "next";

import { AberturaLegal, ListaLegal } from "@/app/(external)/legal/_components/documentos";
import { Rodape, Topo } from "@/app/(external)/vitrine/_components/moldura";
import "@/app/(external)/vitrine/_components/vitrine.css";

const TITULO = "Documentos legais",
  TEXTO = "Termos, privacidade, cookies, segurança e SLA do Saastra, em linguagem direta.";
export const metadata: Metadata = {
  title: TITULO,
  description: TEXTO,
  alternates: { canonical: "/legal" },
  openGraph: { title: TITULO, description: TEXTO, url: "/legal", type: "website", images: ["/compartilhar.png"] },
};

export default function Pagina() {
  return (
    <div className="vt">
      <Topo />
      <main>
        <AberturaLegal titulo={TITULO} texto={TEXTO} />
        <ListaLegal />
      </main>
      <Rodape />
    </div>
  );
}
