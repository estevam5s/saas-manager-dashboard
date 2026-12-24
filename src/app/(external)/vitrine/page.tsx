import type { Metadata } from "next";

import { lerVitrine } from "@/lib/vitrine-server";

import { Vitrine } from "./_components/vitrine";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Vitrine de sistemas",
  description: "Sistemas prontos para uso, com preço em reais, planos e o estado de cada um medido o dia inteiro.",
  alternates: { canonical: "/vitrine" },
  openGraph: {
    title: "Vitrine de sistemas",
    description: "Compare os sistemas, veja o preço e se cada um está no ar.",
    type: "website",
    url: "/vitrine",
    images: [{ url: "/compartilhar.png", width: 1200, height: 630, alt: "Saastra" }],
  },
};

export default async function VitrinePage() {
  return <Vitrine {...(await lerVitrine())} agora={Date.now()} />;
}
