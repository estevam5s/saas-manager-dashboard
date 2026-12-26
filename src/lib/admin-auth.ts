import { cookies } from "next/headers";

import { createClient as createSb } from "@supabase/supabase-js";

import { ehAdmin } from "@/lib/papel";
import { igualSeguro } from "@/lib/segredo";
import { CABECALHO_2FA, COOKIE_2FA, provaValida } from "@/lib/segundo-fator";
import { createAdminClient, createClient } from "@/lib/supabase/server";

// ── Autenticação da API admin ────────────────────────────────────────────────
// Aceita DOIS modos, para servir tanto o painel quanto a CLI `saas`:
//   1) Bearer <access_token> do Supabase (obtido no /api/admin/login com email+senha)
//   2) x-admin-key / ?key= igual a ADMIN_CLI_KEY (ou SAAS_OVERVIEW_KEY como fallback)
// Em ambos exige papel de admin; nas sessões, também a prova do segundo fator (cabeçalho na CLI, cookie no painel).

export type AdminIdentity = { mode: "session" | "key"; userId?: string; email?: string };

function adminKey(): string {
  return process.env.ADMIN_CLI_KEY || process.env.SAAS_OVERVIEW_KEY || "";
}

export async function authenticateAdmin(req: Request): Promise<AdminIdentity | null> {
  const url = new URL(req.url);
  const authHeader = req.headers.get("authorization") || "";
  const bearer = authHeader.toLowerCase().startsWith("bearer ") ? authHeader.slice(7).trim() : "";
  const provided =
    req.headers.get("x-admin-key") || url.searchParams.get("key") || (bearer && !bearer.includes(".") ? bearer : "");

  // Modo 2 — chave da CLI/máquina
  const expected = adminKey();
  if (expected && provided && igualSeguro(provided, expected)) {
    return { mode: "key" };
  }

  // Modo 1 — token de sessão Supabase (JWT tem 2 pontos)
  if (bearer && bearer.split(".").length === 3) {
    try {
      const sb = createSb(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
        auth: { autoRefreshToken: false, persistSession: false },
      });
      const { data, error } = await sb.auth.getUser(bearer);
      if (error || !data.user) return null;
      if (!ehAdmin(data.user) || !(await provaValida(req.headers.get(CABECALHO_2FA), data.user.id))) return null;
      return { mode: "session", userId: data.user.id, email: data.user.email || undefined };
    } catch {
      return null;
    }
  }

  // Modo 3 — sessão via cookie (navegador / painel admin logado)
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user && ehAdmin(user) && (await provaValida((await cookies()).get(COOKIE_2FA)?.value, user.id)))
      return { mode: "session", userId: user.id, email: user.email || undefined };
  } catch {
    /* noop */
  }

  return null;
}

export function unauthorized() {
  return Response.json({ error: "unauthorized" }, { status: 401 });
}

// GitHub token do dono (primeiro profile admin com token) — usado p/ ler código-fonte privado.
export async function ownerGithubToken(): Promise<string | null> {
  const admin = createAdminClient();
  const { data } = await admin
    .from("profiles")
    .select("github_token")
    .not("github_token", "is", null)
    .limit(1)
    .maybeSingle();
  return (data?.github_token as string) || process.env.GITHUB_TOKEN || null;
}

export function parseRepo(repoUrl?: string | null): { owner: string; repo: string } | null {
  if (!repoUrl) return null;
  const m = repoUrl.match(/github\.com[/:]([^/]+)\/([^/.]+)/i);
  if (!m) return null;
  return { owner: m[1], repo: m[2].replace(/\.git$/, "") };
}
