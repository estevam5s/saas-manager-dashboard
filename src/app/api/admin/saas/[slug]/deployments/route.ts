import { authenticateAdmin, unauthorized, parseRepo, ownerGithubToken } from "@/lib/admin-auth";
import { createAdminClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "Content-Type, Authorization, x-admin-key" };
export function OPTIONS() {
  return new Response(null, { status: 204, headers: cors });
}

// CI/CD: últimas execuções do GitHub Actions (build/test/deploy) do repositório do SaaS.
export async function GET(req: Request, ctx: { params: Promise<{ slug: string }> }) {
  if (!(await authenticateAdmin(req))) return unauthorized();
  const { slug } = await ctx.params;
  const admin = createAdminClient();
  const { data: product } = await admin.from("saas_products").select("repo_url").eq("slug", slug).maybeSingle();
  const parsed = parseRepo(product?.repo_url);
  if (!parsed) return Response.json({ available: false, runs: [] }, { headers: cors });

  const token = await ownerGithubToken();
  try {
    const r = await fetch(`https://api.github.com/repos/${parsed.owner}/${parsed.repo}/actions/runs?per_page=8`, {
      headers: {
        Accept: "application/vnd.github+json",
        "User-Agent": "saas-manager-cli",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    });
    if (!r.ok) return Response.json({ available: false, runs: [], error: `HTTP ${r.status}` }, { headers: cors });
    const j = await r.json();
    const runs = (j.workflow_runs || []).map((w: any) => ({
      id: w.id,
      name: w.name || w.display_title,
      status: w.status, // queued | in_progress | completed
      conclusion: w.conclusion, // success | failure | cancelled | null
      event: w.event,
      branch: w.head_branch,
      created_at: w.created_at,
      url: w.html_url,
      run_number: w.run_number,
    }));
    return Response.json({ available: true, repo: `${parsed.owner}/${parsed.repo}`, runs }, { headers: cors });
  } catch (e: any) {
    return Response.json({ available: false, runs: [], error: e.message }, { headers: cors });
  }
}
