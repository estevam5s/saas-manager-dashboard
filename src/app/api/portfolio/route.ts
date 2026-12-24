import { NextResponse } from "next/server";

import { createClient, createAdminClient } from "@/lib/supabase/server";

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

async function currentUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user;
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
    const { data } = await admin
      .from("portfolio_projects")
      .select("*")
      .eq("owner_id", user.id)
      .order("sort_order");
    return NextResponse.json({ projects: data ?? [] });
  }

  let q = admin.from("portfolio_projects").select("*").eq("status", "ativo").order("sort_order");
  if (owner) q = q.eq("owner_username", owner);
  const { data } = await q;
  return NextResponse.json({ projects: data ?? [] });
}

export async function POST(req: Request) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  if (!body.name) return NextResponse.json({ error: "Nome obrigatório" }, { status: 400 });
  const admin = createAdminClient();
  const { data: prof } = await admin.from("profiles").select("username").eq("id", user.id).maybeSingle();
  const row: Record<string, unknown> = {
    owner_id: user.id,
    owner_username: prof?.username || (user.email || "").split("@")[0],
  };
  for (const f of FIELDS) if (body[f] !== undefined) row[f] = body[f];
  const { data, error } = await admin.from("portfolio_projects").insert(row).select().single();
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ project: data });
}

export async function PATCH(req: Request) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  if (!body.id) return NextResponse.json({ error: "id obrigatório" }, { status: 400 });
  const admin = createAdminClient();
  const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
  for (const f of FIELDS) if (body[f] !== undefined) patch[f] = body[f];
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
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const id = new URL(req.url).searchParams.get("id");
  if (!id) return NextResponse.json({ error: "id obrigatório" }, { status: 400 });
  const admin = createAdminClient();
  await admin.from("portfolio_projects").delete().eq("id", id).eq("owner_id", user.id);
  return NextResponse.json({ ok: true });
}
