"use client";

import { useMemo, useState } from "react";

import { Download, ExternalLink, Code2, Search, Star, GitBranch, Calendar, Layers } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";

export type PortfolioProject = {
  id: string;
  name: string;
  image_url: string | null;
  site_url: string | null;
  repo_url: string | null;
  stack: string[] | null;
  description: string | null;
  category: string | null;
  version: string | null;
  stars?: number | null;
  repo_provider?: string | null;
  status?: string | null;
  updated_at?: string | null;
  owner_username?: string | null;
};

function repoOwner(url: string | null | undefined) {
  const m = (url || "").match(/github\.com\/([^/]+)\/([^/]+)/i);
  return m ? { owner: m[1], repo: m[2].replace(/\.git$/, "") } : null;
}

export function PortfolioCatalog({ projects }: { projects: PortfolioProject[] }) {
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<string | null>(null);
  const [selected, setSelected] = useState<PortfolioProject | null>(null);
  const categories = useMemo(
    () => Array.from(new Set(projects.map((p) => p.category).filter(Boolean))) as string[],
    [projects],
  );

  const filtered = projects.filter((p) => {
    const matchQ =
      !q ||
      p.name.toLowerCase().includes(q.toLowerCase()) ||
      (p.description || "").toLowerCase().includes(q.toLowerCase()) ||
      (p.stack || []).some((s) => s.toLowerCase().includes(q.toLowerCase()));
    const matchC = !cat || p.category === cat;
    return matchQ && matchC;
  });

  return (
    <div>
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-xs">
          <Search className="text-muted-foreground absolute top-1/2 left-3 size-4 -translate-y-1/2" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar projeto ou stack…" className="pl-9" />
        </div>
        <div className="flex flex-wrap gap-1.5">
          <Button size="sm" variant={cat === null ? "default" : "outline"} onClick={() => setCat(null)}>
            Todos
          </Button>
          {categories.map((c) => (
            <Button key={c} size="sm" variant={cat === c ? "default" : "outline"} onClick={() => setCat(c)}>
              {c}
            </Button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <p className="text-muted-foreground py-16 text-center">Nenhum projeto encontrado.</p>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
          {filtered.map((p) => (
            <div
              key={p.id}
              role="button"
              tabIndex={0}
              onClick={() => setSelected(p)}
              onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && setSelected(p)}
              className="bg-card hover:border-primary/40 flex cursor-pointer flex-col overflow-hidden rounded-xl border transition-all hover:shadow-lg"
            >
              <div className="bg-muted relative aspect-video overflow-hidden">
                {p.image_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={p.image_url} alt={p.name} className="size-full object-cover" />
                ) : (
                  <div className="flex size-full items-center justify-center">
                    <Code2 className="text-muted-foreground size-10" />
                  </div>
                )}
                {p.version && (
                  <Badge className="absolute top-3 right-3 text-[10px]" variant="secondary">
                    {p.version}
                  </Badge>
                )}
              </div>
              <div className="flex flex-1 flex-col p-4">
                <div className="flex items-center gap-2">
                  <h3 className="font-semibold tracking-tight">{p.name}</h3>
                  {p.category && (
                    <Badge variant="outline" className="text-[10px]">
                      {p.category}
                    </Badge>
                  )}
                </div>
                <p className="text-muted-foreground mt-1.5 line-clamp-2 flex-1 text-sm">{p.description}</p>
                <div className="mt-3 flex flex-wrap gap-1">
                  {(p.stack || []).slice(0, 5).map((s) => (
                    <Badge key={s} variant="secondary" className="text-[10px]">
                      {s}
                    </Badge>
                  ))}
                </div>
                <div className="mt-4 flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                  {p.site_url && (
                    <Button asChild size="sm" variant="outline" className="h-8 gap-1 text-xs">
                      <a href={p.site_url} target="_blank" rel="noopener noreferrer">
                        <ExternalLink className="size-3.5" /> Site
                      </a>
                    </Button>
                  )}
                  {p.repo_url && (
                    <Button asChild size="sm" variant="outline" className="h-8 gap-1 text-xs">
                      <a href={p.repo_url} target="_blank" rel="noopener noreferrer">
                        <Code2 className="size-3.5" /> Código
                      </a>
                    </Button>
                  )}
                  {p.repo_url && (
                    <Button asChild size="sm" className="ml-auto h-8 gap-1 text-xs">
                      <a href={`/api/portfolio/download?id=${p.id}`}>
                        <Download className="size-3.5" /> .zip
                      </a>
                    </Button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal de detalhes do repositório */}
      <Dialog open={!!selected} onOpenChange={(o) => !o && setSelected(null)}>
        <DialogContent className="max-w-2xl">
          {selected && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-3">
                  {selected.image_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={selected.image_url} alt="" className="size-10 shrink-0 rounded-lg border object-cover" />
                  ) : (
                    <span className="bg-muted grid size-10 shrink-0 place-items-center rounded-lg">
                      <Code2 className="text-muted-foreground size-5" />
                    </span>
                  )}
                  <span className="min-w-0">
                    <span className="block truncate text-lg">{selected.name}</span>
                    {repoOwner(selected.repo_url) && (
                      <span className="text-muted-foreground block truncate text-xs font-normal">
                        {repoOwner(selected.repo_url)!.owner}/{repoOwner(selected.repo_url)!.repo}
                      </span>
                    )}
                  </span>
                </DialogTitle>
              </DialogHeader>

              <div className="flex flex-col gap-4">
                {selected.image_url && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={selected.image_url} alt={selected.name} className="max-h-56 w-full rounded-lg border object-cover" />
                )}

                {/* metadados */}
                <div className="flex flex-wrap gap-2">
                  {selected.category && (
                    <Badge variant="outline" className="gap-1">
                      <Layers className="size-3" /> {selected.category}
                    </Badge>
                  )}
                  {selected.version && (
                    <Badge variant="secondary" className="gap-1">
                      <GitBranch className="size-3" /> {selected.version}
                    </Badge>
                  )}
                  {typeof selected.stars === "number" && selected.stars > 0 && (
                    <Badge variant="secondary" className="gap-1">
                      <Star className="size-3" /> {selected.stars}
                    </Badge>
                  )}
                  {selected.status === "privado" && <Badge variant="outline" className="text-amber-500">privado</Badge>}
                  {selected.updated_at && (
                    <Badge variant="outline" className="text-muted-foreground gap-1">
                      <Calendar className="size-3" /> {new Date(selected.updated_at).toLocaleDateString("pt-BR")}
                    </Badge>
                  )}
                </div>

                <p className="text-muted-foreground text-sm leading-relaxed">
                  {selected.description || "Sem descrição."}
                </p>

                {(selected.stack || []).length > 0 && (
                  <div>
                    <p className="mb-1.5 text-xs font-medium">Stack / linguagens</p>
                    <div className="flex flex-wrap gap-1.5">
                      {(selected.stack || []).map((s) => (
                        <Badge key={s} variant="secondary" className="text-[11px]">{s}</Badge>
                      ))}
                    </div>
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2 border-t pt-4">
                  {selected.site_url && (
                    <Button asChild variant="outline" size="sm" className="gap-1.5">
                      <a href={selected.site_url} target="_blank" rel="noopener noreferrer">
                        <ExternalLink className="size-4" /> Abrir site
                      </a>
                    </Button>
                  )}
                  {selected.repo_url && (
                    <Button asChild variant="outline" size="sm" className="gap-1.5">
                      <a href={selected.repo_url} target="_blank" rel="noopener noreferrer">
                        <Code2 className="size-4" /> Ver no GitHub
                      </a>
                    </Button>
                  )}
                  {selected.repo_url && (
                    <Button asChild size="sm" className="ml-auto gap-1.5">
                      <a href={`/api/portfolio/download?id=${selected.id}`}>
                        <Download className="size-4" /> Baixar .zip
                      </a>
                    </Button>
                  )}
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
