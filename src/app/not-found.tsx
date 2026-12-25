import type { Metadata } from "next";

import { PaginaNaoEncontrada } from "@/app/(external)/legal/_components/documentos";
import { Rodape, Topo } from "@/app/(external)/vitrine/_components/moldura";
import "@/app/(external)/vitrine/_components/vitrine.css";

export const metadata: Metadata = { title: "Página não encontrada", robots: { index: false, follow: true } };
const PAGINAS: [string, string, string][] = [
  ["/", "Início", "O que a Saastra faz"],
  ["/vitrine", "Vitrine", "Os sistemas no ar, com estado e preço"],
  ["/auth/v1/login", "Entrar", "Acesse o painel com a sua conta"],
];

export default function NaoEncontrada() {
  return (
    <div className="vt">
      <Topo />
      <main>
        <PaginaNaoEncontrada paginas={PAGINAS} />
      </main>
      <Rodape />
    </div>
  );
}
