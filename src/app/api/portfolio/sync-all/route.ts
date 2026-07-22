import { NextResponse } from "next/server";

import { createClient, createAdminClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
export const maxDuration = 120;

type GhRepo = {
  name: string;
  full_name: string;
  html_url: string;
  homepage: string | null;
  description: string | null;
  private: boolean;
  fork: boolean;
  archived: boolean;
  language: string | null;
  topics?: string[];
  stargazers_count: number;
  forks_count: number;
  open_issues_count: number;
  default_branch: string;
  pushed_at: string;
  updated_at: string;
  owner?: { login: string; avatar_url: string };
};

// POST — sincroniza TODOS os repositórios do GitHub (perfil + organizações, públicos e privados)
// para portfolio_projects. Repos privados ficam com status "privado" (não aparecem na vitrine pública).
export async function POST() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const admin = createAdminClient();
  const { data: prof } = await admin
    .from("profiles")
    .select("github_token, username")
    .eq("id", user.id)
    .maybeSingle();
  const token = prof?.github_token;
  if (!token)
    return NextResponse.json({ error: "Salve um token do GitHub no painel primeiro.", code: "NO_TOKEN" }, { status: 400 });

  // 1) Buscar todos os repos (owner + membro de org + colaborador), com paginação
  const repos: GhRepo[] = [];
  for (let page = 1; page <= 10; page++) {
    const r = await fetch(
      `https://api.github.com/user/repos?per_page=100&page=${page}&affiliation=owner,organization_member,collaborator&sort=pushed`,
      { headers: { Authorization: `Bearer ${token}`, Accept: "application/vnd.github+json", "User-Agent": "saas-manager" } },
    );
    if (!r.ok) {
      if (page === 1) return NextResponse.json({ error: "Token inválido ou sem escopo 'repo'/'read:org'." }, { status: 400 });
      break;
    }
    const batch = (await r.json()) as GhRepo[];
    if (!Array.isArray(batch) || batch.length === 0) break;
    repos.push(...batch);
    if (batch.length < 100) break;
  }

  // 2) Projetos existentes deste dono (dedupe por repo_url)
  const ownerUsername = prof?.username || (user.email || "").split("@")[0];
  const { data: existing } = await admin
    .from("portfolio_projects")
    .select("id, repo_url")
    .eq("owner_id", user.id);
  const byUrl = new Map(
    ((existing ?? []) as Array<{ id: string; repo_url: string | null }>).map((p) => [(p.repo_url || "").toLowerCase(), p.id]),
  );

  let created = 0;
  let updated = 0;
  const total = repos.length;

  for (let i = 0; i < repos.length; i++) {
    const repo = repos[i];
    const topics = (repo.topics || []).filter(Boolean);
    const stack = [repo.language, ...topics].filter(Boolean).slice(0, 12) as string[];
    const category = topics[0] || repo.language || (repo.fork ? "Fork" : "Repositório");
    const row: Record<string, unknown> = {
      owner_id: user.id,
      owner_username: ownerUsername,
      name: repo.name,
      repo_url: repo.html_url,
      repo_provider: "github",
      site_url: repo.homepage || null,
      description: repo.description || null,
      stack,
      category,
      version: repo.default_branch || null,
      stars: repo.stargazers_count || 0,
      image_url: repo.owner?.avatar_url || null,
      // privados → "privado" (some da vitrine pública, que filtra status=ativo); arquivados → "arquivado"
      status: repo.private ? "privado" : repo.archived ? "arquivado" : "ativo",
      // posição por data de push (mais recente primeiro)
      sort_order: i,
      updated_at: new Date().toISOString(),
    };
    const existingId = byUrl.get(repo.html_url.toLowerCase());
    if (existingId) {
      await admin.from("portfolio_projects").update(row).eq("id", existingId);
      updated++;
    } else {
      await admin.from("portfolio_projects").insert(row);
      created++;
    }
  }

  const privateCount = repos.filter((r) => r.private).length;
  return NextResponse.json({
    ok: true,
    total,
    created,
    updated,
    private: privateCount,
    public: total - privateCount,
    owners: [...new Set(repos.map((r) => r.owner?.login).filter(Boolean))],
  });
}
