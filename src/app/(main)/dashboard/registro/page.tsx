import { redirect } from "next/navigation";

import { Topo } from "@/components/bento";
import { ehAdmin } from "@/lib/papel";
import { createAdminClient, createClient } from "@/lib/supabase/server";

import { type Evento, RegistroLista } from "./_components/lista";

export const dynamic = "force-dynamic";
export const metadata = { title: "Registro" };

export default async function Page() {
  const {
    data: { user },
  } = await (await createClient()).auth.getUser();
  if (!ehAdmin(user)) redirect("/dashboard/default");
  const { data, error } = await createAdminClient()
    .from("saas_logs")
    .select("id,action,detail,level,actor,created_at")
    .order("created_at", { ascending: false })
    .limit(500);
  return (
    <div className="flex flex-col gap-3">
      <Topo titulo="Registro" texto="O que foi feito no painel, por quem e quando. Mostra os 500 acontecimentos mais recentes." />
      <RegistroLista eventos={(data ?? []) as Evento[]} erro={error?.message ?? null} />
    </div>
  );
}
