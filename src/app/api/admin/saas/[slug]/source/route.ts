import { authenticateAdmin, unauthorized, parseRepo, ownerGithubToken } from "@/lib/admin-auth";
import { createAdminClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "Content-Type, Authorization, x-admin-key" };
export function OPTIONS() {
  return new Response(null, { status: 204, headers: cors });
}

// Código-fonte COMPLETO de um SaaS via GitHub. Modos (?format=):
//   tree (padrão) → árvore recursiva de arquivos {path,type,size}
//   file&path=... → conteúdo de um arquivo (texto)
//   zip           → download do repositório inteiro (.zip)
export async function GET(req: Request, ctx: { params: Promise<{ slug: string }> }) {
  if (!(await authenticateAdmin(req))) return unauthorized();
  const { slug } = await ctx.params;
  const url = new URL(req.url);
  const format = url.searchParams.get("format") || "tree";

  const admin = createAdminClient();
  const { data: product } = await admin.from("saas_products").select("repo_url, name").eq("slug", slug).maybeSingle();
  const parsed = parseRepo(product?.repo_url);
  if (!parsed) return Response.json({ error: "SaaS sem repositório GitHub configurado" }, { status: 404, headers: cors });

  const token = await ownerGithubToken();
  const gh = (path: string, init?: RequestInit) =>
    fetch(`https://api.github.com${path}`, {
      ...init,
      headers: {
        Accept: "application/vnd.github+json",
        "User-Agent": "saas-manager-cli",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(init?.headers || {}),
      },
      redirect: "follow",
    });

  // ZIP completo
  if (format === "zip") {
    const ref = url.searchParams.get("ref") || "";
    const r = await gh(`/repos/${parsed.owner}/${parsed.repo}/zipball/${ref}`);
    if (!r.ok || !r.body) {
      return Response.json({ error: "falha ao baixar (repo privado sem token ou inexistente)" }, { status: 502, headers: cors });
    }
    return new Response(r.body, {
      headers: {
        "Content-Type": "application/zip",
        "Content-Disposition": `attachment; filename="${slug}-source.zip"`,
        ...cors,
      },
    });
  }

  // descobre branch default
  const repoInfo = await gh(`/repos/${parsed.owner}/${parsed.repo}`);
  if (!repoInfo.ok) {
    return Response.json({ error: "repositório inacessível", status: repoInfo.status }, { status: 502, headers: cors });
  }
  const info = await repoInfo.json();
  const branch = info.default_branch || "main";

  // Conteúdo de um arquivo específico
  if (format === "file") {
    const path = url.searchParams.get("path") || "";
    if (!path) return Response.json({ error: "path obrigatório" }, { status: 400, headers: cors });
    const r = await gh(`/repos/${parsed.owner}/${parsed.repo}/contents/${encodeURIComponent(path)}?ref=${branch}`);
    if (!r.ok) return Response.json({ error: "arquivo não encontrado" }, { status: 404, headers: cors });
    const j = await r.json();
    const content = j.encoding === "base64" ? Buffer.from(j.content, "base64").toString("utf-8") : j.content || "";
    return Response.json({ path, size: j.size, sha: j.sha, content }, { headers: cors });
  }

  // Árvore recursiva
  const treeRes = await gh(`/repos/${parsed.owner}/${parsed.repo}/git/trees/${branch}?recursive=1`);
  if (!treeRes.ok) return Response.json({ error: "falha ao listar árvore" }, { status: 502, headers: cors });
  const tree = await treeRes.json();
  const files = (tree.tree || []).map((n: any) => ({ path: n.path, type: n.type === "blob" ? "file" : "dir", size: n.size || 0 }));
  return Response.json(
    {
      repo: `${parsed.owner}/${parsed.repo}`,
      branch,
      truncated: !!tree.truncated,
      count: files.length,
      files,
    },
    { headers: cors },
  );
}
