import { redirect } from "next/navigation";

import { ehAdmin } from "@/lib/papel";
import { createAdminClient, createClient } from "@/lib/supabase/server";

import { PortfolioClient, type Projeto } from "./_components/portfolio-client";

export const dynamic = "force-dynamic";
export const metadata = { title: "Portfólio" };

export default async function PortfolioPage() {
  const {
    data: { user },
  } = await (await createClient()).auth.getUser();
  if (!user || !ehAdmin(user)) redirect("/dashboard/default");
  const db = createAdminClient();
  const campos =
    "id,name,image_url,site_url,repo_url,stack,description,category,version,featured,stars,status,updated_at";
  const pagina = (i: number) =>
    db
      .from("portfolio_projects")
      .select(campos)
      .eq("owner_id", user.id)
      .order("sort_order")
      .order("id")
      .range(i * 1000, i * 1000 + 999);
  const [a, b, { data: perfil }] = await Promise.all([
    pagina(0),
    pagina(1),
    db.from("profiles").select("github_token,username").eq("id", user.id).maybeSingle(),
  ]);
  return (
    <PortfolioClient
      projetos={[...(a.data ?? []), ...(b.data ?? [])] as Projeto[]}
      temToken={!!perfil?.github_token}
      usuario={perfil?.username ?? null}
    />
  );
}
