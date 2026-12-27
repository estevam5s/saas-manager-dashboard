import { NextResponse } from "next/server";

import { ehAdmin } from "@/lib/papel";
import { createAdminClient, createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

// GET — lista repositórios do usuário (públicos e privados, de todas as orgs) usando o token salvo
export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user || !ehAdmin(user)) return NextResponse.json({ error: "acesso restrito" }, { status: 403 });

  const admin = createAdminClient();
  const { data: prof } = await admin.from("profiles").select("github_token").eq("id", user.id).maybeSingle();
  const token = prof?.github_token;
  if (!token)
    return NextResponse.json(
      { error: "Salve um token do GitHub no painel primeiro.", code: "NO_TOKEN" },
      { status: 400 },
    );

  // /user/repos com affiliation cobre repos do perfil + de organizações (públicos e privados)
  const repos: any[] = [];
  for (let page = 1; page <= 4; page++) {
    const r = await fetch(
      `https://api.github.com/user/repos?per_page=100&page=${page}&affiliation=owner,organization_member,collaborator&sort=updated`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/vnd.github+json",
          "User-Agent": "saas-manager",
        },
      },
    );
    if (!r.ok) {
      if (page === 1) return NextResponse.json({ error: "Token inválido ou sem escopo 'repo'." }, { status: 400 });
      break;
    }
    const batch = await r.json();
    if (!Array.isArray(batch) || batch.length === 0) break;
    repos.push(...batch);
    if (batch.length < 100) break;
  }

  const list = repos.map((r) => ({
    full_name: r.full_name,
    name: r.name,
    url: r.html_url,
    private: r.private,
    description: r.description,
    language: r.language,
    stars: r.stargazers_count,
    owner: r.owner?.login,
    updated_at: r.updated_at,
  }));
  return NextResponse.json({ repos: list, count: list.length });
}
