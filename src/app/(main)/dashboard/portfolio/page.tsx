"use client";

import { useEffect, useState } from "react";

import Link from "next/link";

import { Download, Code2, Loader2, Plus, Sparkles, Trash2, ExternalLink, KeyRound, ListChecks } from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

type Project = {
  id: string;
  name: string;
  image_url: string | null;
  site_url: string | null;
  repo_url: string | null;
  stack: string[] | null;
  description: string | null;
  category: string | null;
  version: string | null;
  owner_username: string | null;
  status: string | null;
  stars: number | null;
};

// dono do repo (org/usuário) a partir da URL do GitHub
function repoOwner(url: string | null): string | null {
  if (!url) return null;
  const m = url.match(/github\.com\/([^/]+)\//i);
  return m ? m[1] : null;
}

const empty = {
  name: "",
  image_url: "",
  site_url: "",
  repo_url: "",
  stack: "",
  description: "",
  category: "",
  version: "",
};

export default function PortfolioAdminPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState<typeof empty & { id?: string }>(empty);
  const [importUrl, setImportUrl] = useState("");
  const [importing, setImporting] = useState(false);
  const [saving, setSaving] = useState(false);

  // GitHub token
  const [hasToken, setHasToken] = useState(false);
  const [username, setUsername] = useState<string | null>(null);
  const [token, setToken] = useState("");
  const [repos, setRepos] = useState<any[]>([]);
  const [loadingRepos, setLoadingRepos] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [filter, setFilter] = useState<"todos" | "ativo" | "privado">("todos");
  const [search, setSearch] = useState("");

  async function load() {
    setLoading(true);
    const [p, t] = await Promise.all([
      fetch("/api/portfolio?all=1").then((r) => r.json()),
      fetch("/api/portfolio/github-token").then((r) => r.json()),
    ]);
    setProjects(p.projects ?? []);
    setHasToken(!!t.hasToken);
    setUsername(t.username ?? null);
    setLoading(false);
  }
  useEffect(() => {
    load();
  }, []);

  async function saveToken() {
    if (!token.trim()) return toast.error("Cole o token do GitHub.");
    const r = await fetch("/api/portfolio/github-token", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token: token.trim() }),
    });
    const j = await r.json();
    if (!r.ok) return toast.error("Token inválido", { description: j.error });
    setHasToken(true);
    setUsername(j.username ?? username);
    setToken("");
    toast.success("Token do GitHub salvo.");
  }

  async function syncAll() {
    setSyncing(true);
    const r = await fetch("/api/portfolio/sync-all", { method: "POST" });
    const j = await r.json();
    setSyncing(false);
    if (!r.ok) return toast.error("Falha na sincronização", { description: j.error });
    toast.success(`${j.total} repositórios sincronizados`, {
      description: `${j.created} novos, ${j.updated} atualizados · ${j.public} públicos, ${j.private} privados · ${j.owners?.length || 0} contas/orgs`,
    });
    load();
  }

  async function listRepos() {
    setLoadingRepos(true);
    const r = await fetch("/api/portfolio/repos");
    const j = await r.json();
    setLoadingRepos(false);
    if (!r.ok) return toast.error("Erro", { description: j.error });
    setRepos(j.repos ?? []);
    toast.success(`${j.count} repositórios carregados.`);
  }

  async function importFrom(url: string) {
    if (!url) return toast.error("Informe a URL do repositório.");
    setImporting(true);
    const r = await fetch("/api/portfolio/import", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ repo_url: url }),
    });
    const j = await r.json();
    setImporting(false);
    if (!r.ok) return toast.error("Falha ao importar", { description: j.error });
    const p = j.project;
    setForm({
      name: p.name || "",
      image_url: p.image_url || "",
      site_url: p.site_url || "",
      repo_url: p.repo_url || "",
      stack: (p.stack || []).join(", "),
      description: p.description || "",
      category: p.category || "",
      version: p.version || "",
    });
    toast.success(j.ai ? "Importado e enriquecido com IA." : "Importado do GitHub.");
  }

  async function save() {
    if (!form.name.trim()) return toast.error("Informe o nome do projeto.");
    setSaving(true);
    const body = {
      ...form,
      stack: form.stack
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
    };
    const method = form.id ? "PATCH" : "POST";
    const r = await fetch("/api/portfolio", {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const j = await r.json();
    setSaving(false);
    if (!r.ok) return toast.error("Erro ao salvar", { description: j.error });
    setForm(empty);
    toast.success(form.id ? "Projeto atualizado." : "Projeto adicionado.");
    load();
  }

  async function del(id: string) {
    if (!confirm("Remover este projeto?")) return;
    await fetch(`/api/portfolio?id=${id}`, { method: "DELETE" });
    load();
  }

  function edit(p: Project) {
    setForm({
      id: p.id,
      name: p.name,
      image_url: p.image_url || "",
      site_url: p.site_url || "",
      repo_url: p.repo_url || "",
      stack: (p.stack || []).join(", "),
      description: p.description || "",
      category: p.category || "",
      version: p.version || "",
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <div className="@container/main flex flex-col gap-5 p-4 md:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Portfólio de projetos</h1>
          <p className="text-muted-foreground text-sm">
            Projetos profissionais (fora do escopo SaaS). Importe do GitHub com IA e publique na sua vitrine.
          </p>
        </div>
        {username && (
          <Button asChild variant="outline" size="sm" className="gap-1.5">
            <Link href={`/${username}/projetos`} target="_blank">
              <ExternalLink className="size-3.5" /> Ver vitrine pública
            </Link>
          </Button>
        )}
      </div>

      {/* GitHub token */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <KeyRound className="size-4" /> Token do GitHub
            {hasToken && (
              <Badge variant="default" className="ml-1 text-[10px]">
                configurado{username ? ` · ${username}` : ""}
              </Badge>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <p className="text-muted-foreground text-xs">
            Use um Personal Access Token (classic) com escopo <code>repo</code> + <code>read:org</code> para acessar
            repositórios privados de todas as organizações e do seu perfil.
          </p>
          <div className="flex flex-wrap items-end gap-2">
            <div className="flex flex-1 flex-col gap-1">
              <Label className="text-[11px]">{hasToken ? "Atualizar token" : "Cole seu token"}</Label>
              <Input
                type="password"
                className="h-9 font-mono text-xs"
                value={token}
                onChange={(e) => setToken(e.target.value)}
                placeholder="ghp_…"
              />
            </div>
            <Button size="sm" onClick={saveToken}>
              Salvar token
            </Button>
            <Button size="sm" variant="outline" onClick={listRepos} disabled={!hasToken || loadingRepos}>
              {loadingRepos ? <Loader2 className="size-4 animate-spin" /> : <ListChecks className="size-4" />} Meus repositórios
            </Button>
            <Button size="sm" onClick={syncAll} disabled={!hasToken || syncing}>
              {syncing ? <Loader2 className="size-4 animate-spin" /> : <Download className="size-4" />} Sincronizar todos
            </Button>
          </div>
          <p className="text-muted-foreground text-[11px]">
            <b>Sincronizar todos</b> importa de uma vez todos os repositórios (perfil + organizações, públicos e privados) com
            nome, descrição, stack, stars, categoria e capa. Repositórios privados ficam com selo e não aparecem na vitrine pública.
          </p>
          {repos.length > 0 && (
            <div className="mt-1 grid max-h-56 gap-1.5 overflow-y-auto rounded-lg border p-2 sm:grid-cols-2">
              {repos.map((r) => (
                <button
                  key={r.full_name}
                  onClick={() => importFrom(r.url)}
                  className="hover:bg-accent flex items-center gap-2 rounded-md border px-2.5 py-1.5 text-left text-xs"
                >
                  <Code2 className="size-3.5 shrink-0" />
                  <span className="min-w-0 flex-1 truncate font-medium">{r.full_name}</span>
                  {r.private && <Badge variant="outline" className="text-[9px]">privado</Badge>}
                  {r.language && <span className="text-muted-foreground shrink-0">{r.language}</span>}
                </button>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Import + form */}
      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">{form.id ? "Editar projeto" : "Novo projeto"}</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <div className="flex items-end gap-2">
              <div className="flex flex-1 flex-col gap-1">
                <Label className="text-[11px]">Importar do GitHub (cola a URL)</Label>
                <Input
                  className="h-9 text-xs"
                  value={importUrl}
                  onChange={(e) => setImportUrl(e.target.value)}
                  placeholder="https://github.com/usuario/repo"
                />
              </div>
              <Button size="sm" variant="secondary" onClick={() => importFrom(importUrl)} disabled={importing}>
                {importing ? <Loader2 className="size-4 animate-spin" /> : <Sparkles className="size-4" />} Importar com IA
              </Button>
            </div>
            <div className="bg-border h-px" />
            {(
              [
                ["name", "Nome", "Meu Projeto"],
                ["image_url", "Imagem (URL)", "https://…/capa.png"],
                ["site_url", "URL do site ou backend", "https://…"],
                ["repo_url", "URL do repositório", "https://github.com/…"],
                ["category", "Categoria", "Web App, API, CLI…"],
                ["version", "Versão", "v1.0.0"],
                ["stack", "Stack (separe por vírgula)", "Next.js, TypeScript, Postgres"],
              ] as const
            ).map(([k, label, ph]) => (
              <div key={k} className="flex flex-col gap-1">
                <Label className="text-[11px]">{label}</Label>
                <Input
                  className="h-9 text-xs"
                  value={(form as any)[k]}
                  onChange={(e) => setForm({ ...form, [k]: e.target.value })}
                  placeholder={ph}
                />
              </div>
            ))}
            <div className="flex flex-col gap-1">
              <Label className="text-[11px]">Descrição</Label>
              <Textarea
                className="text-xs"
                rows={3}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </div>
            <div className="flex gap-2">
              <Button onClick={save} disabled={saving} className="flex-1">
                {saving ? <Loader2 className="size-4 animate-spin" /> : <Plus className="size-4" />}
                {form.id ? "Salvar alterações" : "Adicionar projeto"}
              </Button>
              {form.id && (
                <Button variant="outline" onClick={() => setForm(empty)}>
                  Cancelar
                </Button>
              )}
            </div>
          </CardContent>
        </Card>

        {/* List */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">
              Repositórios ({projects.length})
              {projects.length > 0 && (
                <span className="text-muted-foreground ml-2 text-xs font-normal">
                  {projects.filter((p) => p.status === "privado").length} privados ·{" "}
                  {projects.filter((p) => p.status === "ativo").length} públicos
                </span>
              )}
            </CardTitle>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <div className="flex gap-1">
                {(["todos", "ativo", "privado"] as const).map((f) => (
                  <Button key={f} size="sm" variant={filter === f ? "default" : "outline"} className="h-7 text-xs" onClick={() => setFilter(f)}>
                    {f === "todos" ? "Todos" : f === "ativo" ? "Públicos" : "Privados"}
                  </Button>
                ))}
              </div>
              <Input className="h-7 flex-1 text-xs" placeholder="Buscar…" value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="text-muted-foreground flex items-center gap-2 py-6 text-sm">
                <Loader2 className="size-4 animate-spin" /> Carregando…
              </div>
            ) : projects.length === 0 ? (
              <p className="text-muted-foreground py-6 text-center text-sm">
                Nenhum repositório. Salve o token e clique em <b>Sincronizar todos</b>.
              </p>
            ) : (
              <div className="flex max-h-[560px] flex-col gap-2 overflow-y-auto pr-1">
                {projects
                  .filter((p) => filter === "todos" || p.status === filter)
                  .filter((p) => {
                    const t = search.trim().toLowerCase();
                    if (!t) return true;
                    return (
                      p.name.toLowerCase().includes(t) ||
                      (p.description || "").toLowerCase().includes(t) ||
                      (repoOwner(p.repo_url) || "").toLowerCase().includes(t) ||
                      (p.stack || []).some((s) => s.toLowerCase().includes(t))
                    );
                  })
                  .map((p) => (
                  <div key={p.id} className="bg-card rounded-lg border p-3">
                    <div className="flex items-start gap-3">
                      {p.image_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={p.image_url} alt="" className="size-10 shrink-0 rounded-md object-cover" />
                      ) : (
                        <div className="bg-muted flex size-10 shrink-0 items-center justify-center rounded-md">
                          <Code2 className="text-muted-foreground size-5" />
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <p className="truncate text-sm font-semibold">{p.name}</p>
                          {p.status === "privado" && (
                            <Badge variant="outline" className="border-amber-500/40 text-[9px] text-amber-500">
                              <KeyRound className="mr-0.5 size-2.5" /> privado
                            </Badge>
                          )}
                          {p.status === "arquivado" && <Badge variant="outline" className="text-[9px]">arquivado</Badge>}
                          {typeof p.stars === "number" && p.stars > 0 && (
                            <Badge variant="secondary" className="text-[9px]">★ {p.stars}</Badge>
                          )}
                        </div>
                        <p className="text-muted-foreground text-[10px]">
                          {repoOwner(p.repo_url) ? `${repoOwner(p.repo_url)} · ` : ""}
                          {p.category || "—"}
                        </p>
                        <p className="text-muted-foreground line-clamp-1 text-xs">{p.description}</p>
                        <div className="mt-1.5 flex flex-wrap gap-1">
                          {(p.stack || []).slice(0, 4).map((s) => (
                            <Badge key={s} variant="secondary" className="text-[9px]">
                              {s}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    </div>
                    <div className="mt-2 flex items-center gap-1">
                      {p.repo_url && (
                        <Button asChild size="sm" variant="ghost" className="h-7 gap-1 text-xs">
                          <a href={`/api/portfolio/download?id=${p.id}`}>
                            <Download className="size-3.5" /> .zip
                          </a>
                        </Button>
                      )}
                      <Button size="sm" variant="ghost" className="h-7 text-xs" onClick={() => edit(p)}>
                        Editar
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="ml-auto size-7"
                        onClick={() => del(p.id)}
                      >
                        <Trash2 className="text-destructive size-3.5" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
