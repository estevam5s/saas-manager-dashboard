import { Code2 } from "lucide-react";

import { createAdminClient } from "@/lib/supabase/server";

import { PortfolioCatalog } from "../../projetos/_components/portfolio-catalog";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ user: string }> }) {
  const { user } = await params;
  return {
    title: `Projetos de ${user} · Portfólio`,
    description: `Projetos e repositórios GitHub de ${user}.`,
  };
}

// Interface ampla (estilo vitrine), mas com os REPOSITÓRIOS do GitHub (portfolio_projects).
export default async function UserProjetosPage({ params }: { params: Promise<{ user: string }> }) {
  const { user } = await params;
  const admin = createAdminClient();
  const { data } = await admin
    .from("portfolio_projects")
    .select("*")
    .eq("status", "ativo")
    .eq("owner_username", user)
    .order("sort_order");
  const projects = (data ?? []) as any[];

  return (
    <main className="text-foreground min-h-screen bg-background">
      <section className="relative overflow-hidden border-b">
        <div className="bg-primary/15 absolute -top-24 right-0 size-72 rounded-full blur-3xl" />
        <div className="mx-auto max-w-[1600px] px-4 py-20 text-center sm:px-6 lg:px-10">
          <div className="text-muted-foreground bg-card mx-auto mb-5 inline-flex items-center gap-2 rounded-full border px-4 py-1.5 text-sm">
            <Code2 className="text-primary size-3.5" /> Portfólio de @{user}
          </div>
          <h1 className="mx-auto max-w-3xl text-4xl font-bold tracking-tight md:text-6xl">
            Projetos de <span className="text-primary">{user}</span>
          </h1>
          <p className="text-muted-foreground mx-auto mt-5 max-w-2xl text-lg">
            {projects.length} repositório(s) — visite, veja o código no GitHub e baixe em .zip.
          </p>
        </div>
      </section>
      <section className="mx-auto max-w-[1600px] px-4 py-12 sm:px-6 lg:px-10">
        <PortfolioCatalog projects={projects} />
      </section>
    </main>
  );
}
