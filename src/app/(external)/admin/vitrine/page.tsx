import { lerVitrine } from "@/lib/vitrine-server";

import { Vitrine } from "../../vitrine/_components/vitrine";

export const dynamic = "force-dynamic";

export const metadata = { title: "Vitrine (admin)", robots: { index: false } };

export default async function AdminVitrinePage() {
  return <Vitrine {...(await lerVitrine())} agora={Date.now()} />;
}
