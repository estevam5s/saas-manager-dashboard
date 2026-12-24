import { createAdminClient, createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

function parseRepo(url: string): { owner: string; repo: string } | null {
  const m = (url || "").match(/github\.com[/:]([^/]+)\/([^/.]+)/i);
  if (!m) return null;
  return { owner: m[1], repo: m[2].replace(/\.git$/, "") };
}

// GET ?id= — baixa o repositório do projeto como .zip (usa o token do dono p/ repos privados)
export async function GET(req: Request) {
  const id = new URL(req.url).searchParams.get("id");
  if (!id) return new Response("id obrigatório", { status: 400 });

  const admin = createAdminClient();
  const { data: project } = await admin
    .from("portfolio_projects")
    .select("repo_url, owner_id, name")
    .eq("id", id)
    .maybeSingle();
  if (!project?.repo_url) return new Response("Projeto sem repositório.", { status: 404 });

  const parsed = parseRepo(project.repo_url);
  if (!parsed) return new Response("Apenas download via GitHub é suportado.", { status: 400 });

  // O token GitHub do dono abre repositórios privados: só é usado quando quem baixa é o
  // próprio dono ou o administrador. Para o público, o download vale só para repositório público.
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const podeUsarToken =
    !!user && (user.id === project.owner_id || (user.app_metadata as { role?: string } | undefined)?.role === "admin");

  let token: string | undefined;
  if (project.owner_id && podeUsarToken) {
    const { data: prof } = await admin.from("profiles").select("github_token").eq("id", project.owner_id).maybeSingle();
    token = prof?.github_token || undefined;
  }

  const ghRes = await fetch(`https://api.github.com/repos/${parsed.owner}/${parsed.repo}/zipball`, {
    headers: {
      Accept: "application/vnd.github+json",
      "User-Agent": "saas-manager",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    redirect: "follow",
  });
  if (!ghRes.ok || !ghRes.body) {
    return new Response("Não foi possível baixar o repositório (privado sem token ou inexistente).", { status: 502 });
  }

  const filename = `${parsed.repo}.zip`;
  return new Response(ghRes.body, {
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}
