import { NextResponse } from "next/server";

import { createClient, createAdminClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

function parseRepo(url: string): { owner: string; repo: string } | null {
  const m = (url || "").match(/github\.com[/:]([^/]+)\/([^/.\s]+)/i);
  if (!m) return null;
  return { owner: m[1], repo: m[2].replace(/\.git$/, "") };
}

async function ghToken(userId: string) {
  const admin = createAdminClient();
  const { data } = await admin.from("profiles").select("github_token").eq("id", userId).maybeSingle();
  return data?.github_token || process.env.GITHUB_TOKEN || undefined;
}

// GET ?slug= — dados ao vivo do repositório vinculado ao SaaS
export async function GET(req: Request) {
  const slug = new URL(req.url).searchParams.get("slug");
  if (!slug) return NextResponse.json({ error: "slug obrigatório" }, { status: 400 });
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const admin = createAdminClient();
  const { data: product } = await admin
    .from("saas_products")
    .select("repo_url")
    .eq("slug", slug)
    .maybeSingle();
  const repoUrl = product?.repo_url || "";
  const parsed = repoUrl ? parseRepo(repoUrl) : null;
  if (!parsed) return NextResponse.json({ repo_url: repoUrl, linked: false, stats: null });

  const token = user ? await ghToken(user.id) : undefined;
  const headers: Record<string, string> = { Accept: "application/vnd.github+json", "User-Agent": "saas-manager" };
  if (token) headers.Authorization = `Bearer ${token}`;

  const r = await fetch(`https://api.github.com/repos/${parsed.owner}/${parsed.repo}`, { headers });
  if (!r.ok) {
    return NextResponse.json({
      repo_url: repoUrl,
      linked: false,
      error: r.status === 404 ? "Repositório não encontrado (privado? salve um token do GitHub no Portfólio)." : `GitHub ${r.status}`,
      stats: null,
    });
  }
  const repo = await r.json();
  const commit = await fetch(`https://api.github.com/repos/${parsed.owner}/${parsed.repo}/commits?per_page=1`, { headers })
    .then((x) => (x.ok ? x.json() : null))
    .catch(() => null);

  return NextResponse.json({
    repo_url: repoUrl,
    linked: true,
    stats: {
      full_name: repo.full_name,
      description: repo.description,
      private: repo.private,
      stars: repo.stargazers_count,
      forks: repo.forks_count,
      open_issues: repo.open_issues_count,
      language: repo.language,
      default_branch: repo.default_branch,
      license: repo.license?.spdx_id || null,
      pushed_at: repo.pushed_at,
      last_commit: commit?.[0]?.commit?.message?.split("\n")[0] || null,
      last_commit_author: commit?.[0]?.commit?.author?.name || null,
      html_url: repo.html_url,
      owner: parsed.owner,
      repo: parsed.repo,
    },
  });
}

// POST { slug, repo_url } — vincula/atualiza a URL do repositório do SaaS
export async function POST(req: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const { slug, repo_url } = await req.json().catch(() => ({}));
  if (!slug) return NextResponse.json({ error: "slug obrigatório" }, { status: 400 });
  if (repo_url && !parseRepo(repo_url)) return NextResponse.json({ error: "URL de repositório GitHub inválida." }, { status: 400 });

  const admin = createAdminClient();
  const { error } = await admin
    .from("saas_products")
    .update({ repo_url: repo_url || null, updated_at: new Date().toISOString() })
    .eq("slug", slug);
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ ok: true });
}
