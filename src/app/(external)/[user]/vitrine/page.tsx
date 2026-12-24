import { lerVitrine } from "@/lib/vitrine-server";

import { Vitrine } from "../../vitrine/_components/vitrine";

export const dynamic = "force-dynamic";

const limpo = (u: string) => decodeURIComponent(u).slice(0, 40);

export async function generateMetadata({ params }: { params: Promise<{ user: string }> }) {
  return { title: `Vitrine de ${limpo((await params).user)}`, robots: { index: false } };
}

export default async function UserVitrinePage({ params }: { params: Promise<{ user: string }> }) {
  return <Vitrine {...(await lerVitrine())} agora={Date.now()} dono={limpo((await params).user)} />;
}
