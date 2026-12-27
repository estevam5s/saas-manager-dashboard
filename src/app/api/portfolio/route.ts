import { NextResponse } from "next/server";

import { ehAdmin } from "@/lib/papel";
import { createAdminClient, createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const FIELDS = [
  "name",
  "image_url",
  "site_url",
  "repo_url",
  "repo_provider",
  "stack",
  "description",
  "category",
  "version",
  "featured",
  "stars",
  "status",
  "sort_order",
];

const PUBLICO =
  "id,owner_username,name,image_url,site_url,repo_url,stack,description,category,version,featured,stars,updated_at";

async function currentUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user;
}

// O portfólio é público e do dono do site: só o administrador escreve nele.
async function dono() {
  const user = await currentUser();
  return ehAdmin(user) ? user : null;
}

const STATUS = ["ativo", "privado", "arquivado"];
/** Só o que a tela edita, com tamanho e tipo conferidos. Link que não é http(s) não entra. */
function limpar(body: Record<string, unknown>): Record<string, unknown> | string {
  const row: Record<string, unknown> = {};
  for (const f of FIELDS) {
    const v = body[f];
    if (v === undefined) continue;
    if (f.endsWith("_url")) {
      if (v && !/^https?:\/\/[^\s"'<>]{3,500}$/i.test(String(v))) return "Os endereços precisam começar com https://";
      row[f] = v || null;
    } else if (f === "stack") row[f] = Array.isArray(v) ? v.slice(0, 20).map((x) => String(x).slice(0, 60)) : [];
    else if (f === "featured") row[f] = !!v;
    else if (f === "stars" || f === "sort_order") row[f] = Number(v) || 0;
    else if (f === "status") {
      if (!STATUS.includes(String(v))) return "Situação inválida.";
      row[f] = v;
    } else row[f] = v == null ? null : String(v).slice(0, f === "description" ? 2000 : 200);
  }
  return row;
}

// GET — lista pública (?owner=username, só ativos) OU admin (?all=1, inclui privados/arquivados)
export async function GET(req: Request) {
  const url = new URL(req.url);
  const owner = url.searchParams.get("owner");
  const all = url.searchParams.get("all") === "1";
  const admin = createAdminClient();

  if (all) {
    const user = await currentUser();
    if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
    const { data } = await admin.from("portfolio_projects").select("*").eq("owner_id", user.id).order("sort_order");
    return NextResponse.json({ projects: data ?? [] });
  }

  let q = admin.from("portfolio_projects").select(PUBLICO).eq("status", "ativo").order("sort_order");
  if (owner) q = q.eq("owner_username", owner);
  const { data } = await q;
  return NextResponse.json({ projects: data ?? [] });
}

export async function POST(req: Request) {
  const user = await dono();
  if (!user) return NextResponse.json({ error: "acesso restrito" }, { status: 403 });
  const body = await req.json().catch(() => ({}));
  if (!body.name) return NextResponse.json({ error: "Nome obrigatório" }, { status: 400 });
  const admin = createAdminClient();
  const { data: prof } = await admin.from("profiles").select("username").eq("id", user.id).maybeSingle();
  const campos = limpar(body);
  if (typeof campos === "string") return NextResponse.json({ error: campos }, { status: 400 });
  const row = { ...campos, owner_id: user.id, owner_username: prof?.username || (user.email || "").split("@")[0] };
  const { data, error } = await admin.from("portfolio_projects").insert(row).select().single();
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ project: data });
}

export async function PATCH(req: Request) {
  const user = await dono();
  if (!user) return NextResponse.json({ error: "acesso restrito" }, { status: 403 });
  const body = await req.json().catch(() => ({}));
  if (!body.id) return NextResponse.json({ error: "id obrigatório" }, { status: 400 });
  const admin = createAdminClient();
  const patch = limpar(body);
  if (typeof patch === "string") return NextResponse.json({ error: patch }, { status: 400 });
  const { data, error } = await admin
    .from("portfolio_projects")
    .update(patch)
    .eq("id", body.id)
    .eq("owner_id", user.id)
    .select()
    .single();
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ project: data });
}

export async function DELETE(req: Request) {
  const user = await dono();
  if (!user) return NextResponse.json({ error: "acesso restrito" }, { status: 403 });
  const id = new URL(req.url).searchParams.get("id");
  if (!id) return NextResponse.json({ error: "id obrigatório" }, { status: 400 });
  const admin = createAdminClient();
  await admin.from("portfolio_projects").delete().eq("id", id).eq("owner_id", user.id);
  return NextResponse.json({ ok: true });
}
