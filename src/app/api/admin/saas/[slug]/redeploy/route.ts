import { authenticateAdmin, unauthorized, parseRepo, ownerGithubToken } from "@/lib/admin-auth";
import { createAdminClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "Content-Type, Authorization, x-admin-key" };
export function OPTIONS() {
  return new Response(null, { status: 204, headers: cors });
}

// Força um novo deploy: re-executa a última run do GitHub Actions do repositório (rerun).
export async function POST(req: Request, ctx: { params: Promise<{ slug: string }> }) {
  const id = await authenticateAdmin(req);
  if (!id) return unauthorized();
  const { slug } = await ctx.params;
  const admin = createAdminClient();
  const { data: product } = await admin.from("saas_products").select("id, repo_url").eq("slug", slug).maybeSingle();
  const parsed = parseRepo(product?.repo_url);
  if (!parsed) return Response.json({ error: "SaaS sem repositório" }, { status: 400, headers: cors });

  const token = await ownerGithubToken();
  if (!token) return Response.json({ error: "sem token do GitHub (salve no painel)" }, { status: 400, headers: cors });
  const gh = (p: string, init?: RequestInit) =>
    fetch(`https://api.github.com${p}`, {
      ...init,
      headers: {
        Accept: "application/vnd.github+json",
        "User-Agent": "saas-manager-cli",
        Authorization: `Bearer ${token}`,
        ...(init?.headers || {}),
      },
    });

  // pega a última run e re-executa
  const listed = await gh(`/repos/${parsed.owner}/${parsed.repo}/actions/runs?per_page=1`);
  if (!listed.ok) return Response.json({ error: `GitHub ${listed.status}` }, { status: 502, headers: cors });
  const j = await listed.json();
  const run = j.workflow_runs?.[0];
  if (!run) return Response.json({ error: "nenhuma workflow run encontrada para re-deploy" }, { status: 404, headers: cors });

  const rerun = await gh(`/repos/${parsed.owner}/${parsed.repo}/actions/runs/${run.id}/rerun`, { method: "POST" });
  if (!rerun.ok && rerun.status !== 201) {
    const t = await rerun.text();
    return Response.json({ error: `falha no rerun (${rerun.status}): ${t.slice(0, 120)}` }, { status: 502, headers: cors });
  }

  await admin.from("saas_logs").insert({
    product_id: product!.id,
    action: "redeploy",
    detail: `Re-executou workflow #${run.run_number} (${run.name})`,
    level: "info",
    actor: id.email || id.mode,
  });

  return Response.json({ ok: true, message: `Deploy disparado (rerun de #${run.run_number})`, run_url: run.html_url }, { headers: cors });
}
