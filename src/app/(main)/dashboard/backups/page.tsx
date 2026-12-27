import { redirect } from "next/navigation";

import { lerCopias } from "@/lib/copias";
import { ehAdmin } from "@/lib/papel";
import { createClient } from "@/lib/supabase/server";

import { BackupsClient } from "./_components/backups-client";

export const dynamic = "force-dynamic";
export const metadata = { title: "Backups" };

export default async function BackupsPage() {
  const {
    data: { user },
  } = await (await createClient()).auth.getUser();
  if (!ehAdmin(user)) redirect("/dashboard/default");
  const { dados, erro } = await lerCopias();
  return <BackupsClient dados={dados} erro={erro} agora={Date.now()} />;
}
