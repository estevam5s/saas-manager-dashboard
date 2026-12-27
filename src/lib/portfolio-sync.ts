import type { SupabaseClient } from "@supabase/supabase-js";

type Repo = {
  name: string;
  html_url: string;
  homepage: string | null;
  description: string | null;
  private: boolean;
  fork: boolean;
  archived: boolean;
  language: string | null;
  topics?: string[];
  stargazers_count: number;
  pushed_at: string;
  owner?: { login: string; avatar_url: string };
};
export type ResultadoSync = {
  total: number;
  created: number;
  updated: number;
  archived: number;
  public: number;
  private: number;
  owners: string[];
};
// biome-ignore lint/suspicious/noExplicitAny: linha crua do Supabase
type Linha = Record<string, any>;

export async function lerRepos(token: string): Promise<Repo[]> {
  const pagina = async (n: number): Promise<Repo[]> => {
    const r = await fetch(
      `https://api.github.com/user/repos?per_page=100&page=${n}&affiliation=owner,organization_member,collaborator&sort=pushed`,
      {
        headers: { Authorization: `Bearer ${token}`, Accept: "application/vnd.github+json", "User-Agent": "saastra" },
        cache: "no-store",
        signal: AbortSignal.timeout(30_000),
      },
    );
    if (r.status === 401) throw new Error("O GitHub recusou o token. Cole um novo.");
    if (!r.ok) throw new Error(`O GitHub respondeu ${r.status}.`);
    return (await r.json()) as Repo[];
  };
  const todos: Repo[] = [];
  for (let n = 1; n <= 30; n += 5) {
    const lote = await Promise.all([0, 1, 2, 3, 4].map((i) => pagina(n + i)));
    todos.push(...lote.flat());
    if (lote.at(-1)?.length !== 100) break;
  }
  return todos;
}

/**
 * Traz do GitHub o que mudou, sem apagar o que a pessoa escreveu (nome, descrição, categoria, capa).
 * Repositório que virou privado sai da vitrine na hora; o que sumiu do GitHub fica arquivado.
 */
export async function sincronizar(
  db: SupabaseClient,
  dono: { id: string; username: string },
  repos: Repo[],
): Promise<ResultadoSync> {
  if (!repos.length) throw new Error("O GitHub não devolveu nenhum repositório. Nada foi alterado.");
  const atuais: Linha[] = [];
  for (let i = 0; ; i += 1000) {
    const { data, error } = await db
      .from("portfolio_projects")
      .select("*")
      .eq("owner_id", dono.id)
      .order("id")
      .range(i, i + 999);
    if (error) throw new Error("Não consegui ler o portfólio.");
    atuais.push(...(data ?? []));
    if ((data?.length ?? 0) < 1000) break;
  }
  const por = new Map(atuais.map((p) => [String(p.repo_url ?? "").toLowerCase(), p]));
  const agora = new Date().toISOString();
  const novos: Linha[] = [];
  const mudados: Linha[] = [];
  const vistos = new Set<string>();

  repos.forEach((r, i) => {
    const url = r.html_url.toLowerCase();
    if (vistos.has(url)) return;
    vistos.add(url);
    const status = r.private ? "privado" : r.archived ? "arquivado" : "ativo";
    const stack = [r.language, ...(r.topics ?? [])].filter(Boolean).slice(0, 12);
    const velho = por.get(url);
    if (velho)
      mudados.push({
        ...velho,
        // Quem escondeu um projeto público continua com ele escondido.
        status: status === "ativo" && velho.status === "arquivado" ? "arquivado" : status,
        stars: r.stargazers_count ?? 0,
        sort_order: i,
        description: velho.description || r.description || null,
        site_url: velho.site_url || r.homepage || null,
        stack: velho.stack?.length ? velho.stack : stack,
        version: ["main", "master"].includes(velho.version) ? null : velho.version,
        updated_at: r.pushed_at || agora,
      });
    else
      novos.push({
        owner_id: dono.id,
        owner_username: dono.username,
        name: r.name,
        repo_url: r.html_url,
        repo_provider: "github",
        site_url: r.homepage || null,
        description: r.description || null,
        stack,
        category: r.topics?.[0] || r.language || (r.fork ? "Fork" : "Repositório"),
        stars: r.stargazers_count ?? 0,
        image_url: r.owner?.avatar_url || null,
        status,
        sort_order: i,
        updated_at: r.pushed_at || agora,
      });
  });
  const sumidos = atuais.filter(
    (p) =>
      p.repo_provider === "github" && p.status !== "arquivado" && !vistos.has(String(p.repo_url ?? "").toLowerCase()),
  );

  const grava = async (linhas: Linha[], como: "insert" | "upsert") => {
    for (let i = 0; i < linhas.length; i += 200) {
      const parte = linhas.slice(i, i + 200);
      const t = db.from("portfolio_projects");
      const { error } = como === "insert" ? await t.insert(parte) : await t.upsert(parte, { onConflict: "id" });
      if (error) throw new Error("O banco recusou parte da gravação. Rode de novo.");
    }
  };
  // Primeiro o que protege: tirar da vitrine o que ficou privado ou sumiu.
  await grava([...mudados, ...sumidos.map((p) => ({ ...p, status: "arquivado" }))], "upsert");
  await grava(novos, "insert");
  const priv = repos.filter((r) => r.private).length;
  return {
    total: repos.length,
    created: novos.length,
    updated: mudados.length,
    archived: sumidos.length,
    private: priv,
    public: repos.length - priv,
    owners: [...new Set(repos.map((r) => r.owner?.login ?? "").filter(Boolean))],
  };
}
