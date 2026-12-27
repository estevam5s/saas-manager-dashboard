import { NextResponse } from "next/server";

import { ehAdmin } from "@/lib/papel";
import { createAdminClient, createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

async function currentUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user;
}

// GET — informa se o usuário já salvou um token (sem expor o valor)
export async function GET() {
  const user = await currentUser();
  if (!user || !ehAdmin(user)) return NextResponse.json({ error: "acesso restrito" }, { status: 403 });
  const admin = createAdminClient();
  const { data } = await admin.from("profiles").select("github_token, username").eq("id", user.id).maybeSingle();
  return NextResponse.json({ hasToken: !!data?.github_token, username: data?.username || null });
}

// POST — salva o token do GitHub do usuário; valida no GitHub antes
export async function POST(req: Request) {
  const user = await currentUser();
  if (!user || !ehAdmin(user)) return NextResponse.json({ error: "acesso restrito" }, { status: 403 });
  const { token, username } = await req.json().catch(() => ({}));
  const admin = createAdminClient();

  const patch: Record<string, unknown> = {};
  if (username !== undefined)
    patch.username = String(username)
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_-]/g, "");

  if (token) {
    const r = await fetch("https://api.github.com/user", {
      headers: { Authorization: `Bearer ${token}`, Accept: "application/vnd.github+json" },
    });
    if (!r.ok) return NextResponse.json({ error: "Token do GitHub inválido." }, { status: 400 });
    const gh = await r.json();
    patch.github_token = token;
    if (username === undefined && !patch.username && gh.login) patch.username = String(gh.login).toLowerCase();
  } else if (token === "") {
    patch.github_token = null;
  }

  const { error } = await admin.from("profiles").update(patch).eq("id", user.id);
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ ok: true, username: patch.username });
}
