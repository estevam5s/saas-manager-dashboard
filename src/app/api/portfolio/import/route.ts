import { NextResponse } from "next/server";

import { ehAdmin } from "@/lib/papel";
import { createAdminClient, createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

function parseRepo(url: string): { owner: string; repo: string } | null {
  const m = url.match(/github\.com[/:]([^/]+)\/([^/.]+)/i);
  if (!m) return null;
  return { owner: m[1], repo: m[2].replace(/\.git$/, "") };
}

async function gh(path: string, token?: string) {
  const headers: Record<string, string> = { Accept: "application/vnd.github+json", "User-Agent": "saas-manager" };
  if (token) headers.Authorization = `Bearer ${token}`;
  const r = await fetch(`https://api.github.com${path}`, { headers });
  if (!r.ok) return null;
  return r.json();
}

// POST { repo_url } — busca metadados no GitHub (com o token do usuário) + estrutura via IA
export async function POST(req: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user || !ehAdmin(user)) return NextResponse.json({ error: "acesso restrito" }, { status: 403 });

  const { repo_url } = await req.json().catch(() => ({}));
  const parsed = repo_url ? parseRepo(repo_url) : null;
  if (!parsed) return NextResponse.json({ error: "URL de repositório GitHub inválida." }, { status: 400 });

  const admin = createAdminClient();
  const { data: prof } = await admin.from("profiles").select("github_token").eq("id", user.id).maybeSingle();
  const token = prof?.github_token || process.env.GITHUB_TOKEN || undefined;

  const repo = await gh(`/repos/${parsed.owner}/${parsed.repo}`, token);
  if (!repo) {
    return NextResponse.json(
      { error: "Repositório não encontrado ou sem acesso. Salve um token do GitHub com escopo 'repo' no painel." },
      { status: 404 },
    );
  }
  const [langs, releases, readmeRaw] = await Promise.all([
    gh(`/repos/${parsed.owner}/${parsed.repo}/languages`, token),
    gh(`/repos/${parsed.owner}/${parsed.repo}/releases?per_page=1`, token),
    fetch(`https://api.github.com/repos/${parsed.owner}/${parsed.repo}/readme`, {
      headers: {
        Accept: "application/vnd.github.raw+json",
        "User-Agent": "saas-manager",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    })
      .then((r) => (r.ok ? r.text() : ""))
      .catch(() => ""),
  ]);

  const langList = langs ? Object.keys(langs) : [];
  const latestVersion =
    Array.isArray(releases) && releases[0]?.tag_name ? releases[0].tag_name : repo.default_branch ? "v1.0.0" : "";

  // base — vinda direto do GitHub (funciona mesmo sem IA)
  const base = {
    name: repo.name,
    description: (repo.description as string) || "",
    repo_url: repo.html_url,
    repo_provider: "github",
    site_url: repo.homepage || "",
    stack: [...langList, ...((repo.topics as string[]) || [])].slice(0, 12),
    category: (repo.topics && repo.topics[0]) || langList[0] || "Aplicação",
    version: latestVersion,
    stars: repo.stargazers_count || 0,
    image_url: repo.owner?.avatar_url || "",
  };

  // enriquecimento via IA (OpenRouter / modelo Nvidia) — opcional
  const key = process.env.OPENROUTER_API_KEY;
  if (key && (readmeRaw || repo.description)) {
    try {
      const model = process.env.OPENROUTER_MODEL || "nvidia/nemotron-3-super-120b-a12b:free";
      const prompt = `Você analisa repositórios de software. Com base nos dados abaixo, retorne APENAS um JSON válido com informações de portfólio em português do Brasil.

REPOSITÓRIO: ${repo.full_name}
DESCRIÇÃO: ${repo.description || "—"}
LINGUAGENS: ${langList.join(", ") || "—"}
TOPICS: ${(repo.topics || []).join(", ") || "—"}
README (trecho): ${(readmeRaw || "").slice(0, 2500)}

Formato (apenas JSON, sem markdown):
{
  "description": "descrição profissional e clara do projeto em 1-2 frases",
  "category": "categoria curta (ex: Web App, API, CLI, Biblioteca, Mobile, Data, DevOps, Bot)",
  "stack": ["tecnologia 1", "tecnologia 2", "..."]
}`;
      const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${key}`,
          "Content-Type": "application/json",
          "HTTP-Referer": process.env.NEXT_PUBLIC_APP_URL || "https://manager.sysresearch.com.br",
          "X-Title": "Portfolio Import",
        },
        body: JSON.stringify({
          model,
          messages: [
            { role: "system", content: "Você responde sempre com JSON válido em português do Brasil." },
            { role: "user", content: prompt },
          ],
          temperature: 0.4,
          max_tokens: 500,
        }),
        signal: AbortSignal.timeout(45000),
      });
      const j = await res.json();
      const content = j?.choices?.[0]?.message?.content || "";
      const match = content.match(/\{[\s\S]*\}/);
      if (match) {
        const ai = JSON.parse(match[0]);
        if (ai.description) base.description = ai.description;
        if (ai.category) base.category = ai.category;
        if (Array.isArray(ai.stack) && ai.stack.length) base.stack = ai.stack.slice(0, 12);
      }
    } catch {
      // segue com os dados do GitHub
    }
  }

  return NextResponse.json({ project: base, ai: !!key });
}
