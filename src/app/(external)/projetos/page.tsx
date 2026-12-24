import { Code2 } from "lucide-react";

import { createAdminClient } from "@/lib/supabase/server";

import { PortfolioCatalog } from "./_components/portfolio-catalog";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Projetos · Portfólio profissional",
  description: "Projetos profissionais de software — web, APIs, CLIs, bibliotecas e mais.",
  openGraph: { title: "Portfólio de projetos", description: "Projetos profissionais de software.", type: "website" },
};

export default async function ProjetosPage() {
  const admin = createAdminClient();
  const { data } = await admin.from("portfolio_projects").select("*").eq("status", "ativo").order("sort_order");
  const projects = (data ?? []) as any[];

  return (
    <main className="text-foreground min-h-screen bg-background">
      <section className="relative overflow-hidden border-b">
        <div className="bg-primary/15 absolute -top-24 right-0 size-72 rounded-full blur-3xl" />
        <div className="mx-auto max-w-[1600px] px-4 py-20 text-center sm:px-6 lg:px-10">
          <div className="text-muted-foreground bg-card mx-auto mb-5 inline-flex items-center gap-2 rounded-full border px-4 py-1.5 text-sm">
            <Code2 className="text-primary size-3.5" /> Portfólio profissional
          </div>
          <h1 className="mx-auto max-w-3xl text-4xl font-bold tracking-tight md:text-6xl">
            Meus <span className="text-primary">projetos</span>
          </h1>
          <p className="text-muted-foreground mx-auto mt-5 max-w-2xl text-lg">
            Projetos de software fora do escopo SaaS — você pode visitar, ver o código e baixar em .zip.
          </p>
        </div>
      </section>
      <section className="mx-auto max-w-[1600px] px-4 py-12 sm:px-6 lg:px-10">
        <PortfolioCatalog projects={projects} />
      </section>
    </main>
  );
}
