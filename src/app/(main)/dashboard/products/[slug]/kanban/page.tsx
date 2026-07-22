import Link from "next/link";
import { notFound } from "next/navigation";

import { ArrowLeft } from "lucide-react";

import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/server";

import { KanbanBoard } from "./_components/kanban-board";

export default async function KanbanPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const supabase = await createClient();
  const { data: product } = await supabase
    .from("saas_products")
    .select("id, slug, name")
    .eq("slug", slug)
    .maybeSingle();
  if (!product) notFound();

  return (
    <div className="flex h-full w-full flex-col gap-4 p-4 md:p-6 [html[data-content-layout=centered]_&]:!mx-0 [html[data-content-layout=centered]_&]:!max-w-none">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Button asChild variant="ghost" size="sm" className="mb-1 -ml-2 h-7 gap-1.5 text-xs">
            <Link href={`/dashboard/products/${product.slug}`}>
              <ArrowLeft className="size-3.5" /> Voltar ao produto
            </Link>
          </Button>
          <h1 className="text-2xl font-semibold tracking-tight">Quadro Scrum/Kanban — {product.name}</h1>
          <p className="text-muted-foreground text-sm">
            Fluxo Scrum/Kanban: arraste entre Backlog, A Fazer, Em Progresso, Code Review, Review, Testing e Concluído. A
            posição na coluna é salva. Clique numa tarefa para ver e editar os detalhes.
          </p>
        </div>
      </div>
      <KanbanBoard productId={product.id} />
    </div>
  );
}
