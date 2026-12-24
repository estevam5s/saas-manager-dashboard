"use client";

import { useEffect, useState } from "react";

import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import {
  CircleDot,
  Download,
  GitBranch,
  GitFork,
  Link2,
  Loader2,
  RefreshCw,
  Scale,
  Star,
} from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type Stats = {
  full_name: string;
  description: string | null;
  private: boolean;
  stars: number;
  forks: number;
  open_issues: number;
  language: string | null;
  default_branch: string;
  license: string | null;
  pushed_at: string | null;
  last_commit: string | null;
  last_commit_author: string | null;
  html_url: string;
  owner: string;
  repo: string;
};

export function SaasGithubLink({ slug, initialRepoUrl }: { slug: string; initialRepoUrl: string | null }) {
  const [repoUrl, setRepoUrl] = useState(initialRepoUrl || "");
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function refresh() {
    setLoading(true);
    setError(null);
    try {
      const r = await fetch(`/api/products/github?slug=${slug}`);
      const j = await r.json();
      setStats(j.stats ?? null);
      if (j.error) setError(j.error);
      if (j.repo_url) setRepoUrl(j.repo_url);
    } catch {
      setError("Falha ao consultar o GitHub.");
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug]);

  async function saveAndLink() {
    setSaving(true);
    const r = await fetch("/api/products/github", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ slug, repo_url: repoUrl.trim() }),
    });
    const j = await r.json();
    setSaving(false);
    if (!r.ok) return toast.error("Erro ao vincular", { description: j.error });
    toast.success("Repositório vinculado.");
    refresh();
  }

  const zipName = stats ? `${stats.repo}.zip` : "repo.zip";

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <p className="text-muted-foreground text-xs">
          Cole a URL do repositório no GitHub. O vínculo usa o token salvo em <strong>Portfólio</strong> (escopo{" "}
          <code>repo</code>) para ler também repositórios privados.
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <Input
            className="h-9 flex-1 font-mono text-xs"
            value={repoUrl}
            onChange={(e) => setRepoUrl(e.target.value)}
            placeholder="https://github.com/usuario/repo"
          />
          <Button size="sm" onClick={saveAndLink} disabled={saving}>
            {saving ? <Loader2 className="size-4 animate-spin" /> : <Link2 className="size-4" />} Vincular
          </Button>
          <Button size="icon" variant="outline" className="size-9" onClick={refresh} disabled={loading} title="Atualizar">
            <RefreshCw className={`size-4 ${loading ? "animate-spin" : ""}`} />
          </Button>
        </div>
      </div>

      {loading ? (
        <div className="text-muted-foreground flex items-center gap-2 py-3 text-sm">
          <Loader2 className="size-4 animate-spin" /> Consultando o GitHub…
        </div>
      ) : error ? (
        <p className="text-destructive bg-destructive/10 rounded-md px-3 py-2 text-xs">{error}</p>
      ) : stats ? (
        <div className="rounded-lg border p-4">
          <div className="flex flex-wrap items-center gap-2">
            <GitBranch className="size-4" />
            <a href={stats.html_url} target="_blank" rel="noopener noreferrer" className="text-primary text-sm font-semibold hover:underline">
              {stats.full_name}
            </a>
            <Badge variant={stats.private ? "secondary" : "outline"} className="text-[10px]">
              {stats.private ? "privado" : "público"}
            </Badge>
            {stats.language && <Badge variant="outline" className="text-[10px]">{stats.language}</Badge>}
          </div>
          {stats.description && <p className="text-muted-foreground mt-1.5 text-xs">{stats.description}</p>}

          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {[
              { icon: Star, label: "Estrelas", value: stats.stars },
              { icon: GitFork, label: "Forks", value: stats.forks },
              { icon: CircleDot, label: "Issues", value: stats.open_issues },
              { icon: Scale, label: "Licença", value: stats.license || "—" },
            ].map((m) => (
              <div key={m.label} className="bg-muted/40 flex items-center gap-2 rounded-md border px-2.5 py-2">
                <m.icon className="text-muted-foreground size-4" />
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">{m.value}</p>
                  <p className="text-muted-foreground text-[10px]">{m.label}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="text-muted-foreground mt-3 flex flex-col gap-1 text-xs">
            <span>
              Branch padrão: <code className="text-foreground">{stats.default_branch}</code>
            </span>
            {stats.pushed_at && (
              <span>
                Último push: {format(new Date(stats.pushed_at), "d 'de' MMM yyyy, HH:mm", { locale: ptBR })}
              </span>
            )}
            {stats.last_commit && (
              <span className="truncate">
                Último commit: “{stats.last_commit}”{stats.last_commit_author ? ` — ${stats.last_commit_author}` : ""}
              </span>
            )}
          </div>

          <div className="mt-3 flex gap-2">
            <Button asChild size="sm" variant="outline" className="h-8 gap-1.5 text-xs">
              <a href={`https://codeload.github.com/${stats.owner}/${stats.repo}/zip/refs/heads/${stats.default_branch}`} download={zipName}>
                <Download className="size-3.5" /> Baixar .zip
              </a>
            </Button>
          </div>
        </div>
      ) : (
        <p className="text-muted-foreground text-xs">Nenhum repositório vinculado a este SaaS ainda.</p>
      )}
    </div>
  );
}
