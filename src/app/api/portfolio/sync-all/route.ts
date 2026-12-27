import { NextResponse } from "next/server";

import { lerRepos, sincronizar } from "@/lib/portfolio-sync";
import { soAdmin } from "@/lib/so-admin";
import { createAdminClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
export const maxDuration = 120;

export async function POST(req: Request) {
  const p = await soAdmin(req, "portfolio-sync", 4);
  if ("erro" in p) return p.erro;
  const db = createAdminClient();
  const { data: perfil } = await db.from("profiles").select("github_token,username").eq("id", p.user.id).maybeSingle();
  if (!perfil?.github_token)
    return NextResponse.json({ error: "Salve um token do GitHub primeiro.", code: "NO_TOKEN" }, { status: 400 });
  try {
    const username = perfil.username || (p.user.email ?? "").split("@")[0];
    const r = await sincronizar(db, { id: p.user.id, username }, await lerRepos(perfil.github_token));
    return NextResponse.json({ ok: true, ...r });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Falha na sincronização." }, { status: 502 });
  }
}
