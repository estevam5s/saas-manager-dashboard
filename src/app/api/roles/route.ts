import { NextResponse } from "next/server";

import { ehAdmin } from "@/lib/papel";
import { createAdminClient, createClient } from "@/lib/supabase/server";

// Atualiza papel/permissões de um usuário da plataforma. Apenas admins podem chamar.
export async function POST(req: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });

  if (!ehAdmin(user)) return NextResponse.json({ error: "Apenas administradores" }, { status: 403 });

  const body = await req.json().catch(() => null);
  if (!body?.userId) return NextResponse.json({ error: "userId obrigatório" }, { status: 400 });

  const admin = createAdminClient();

  // Alerta para o usuário (registrado em saas_logs; serve de aviso/auditoria).
  if (body.alert) {
    await admin.from("saas_logs").insert({
      action: "user.alert",
      detail: String(body.alert).slice(0, 500),
      level: "warning",
      actor: `admin:${user.email}`,
    });
    return NextResponse.json({ ok: true, alerted: true });
  }

  // Troca de plano do usuário (subscriptions.plan_slug).
  if (typeof body.plan === "string" && body.plan) {
    const { data: mudou, error: subErr } = await admin
      .from("subscriptions")
      .update({ plan_slug: body.plan })
      .eq("user_id", body.userId)
      .select("user_id");
    if (subErr) return NextResponse.json({ error: subErr.message }, { status: 500 });
    if (!mudou?.length)
      return NextResponse.json({ error: "Essa conta ainda não tem assinatura para trocar de plano." }, { status: 404 });
    await admin.from("saas_logs").insert({
      action: "user.plan_changed",
      detail: `${body.userId} → ${body.plan}`,
      level: "info",
      actor: `admin:${user.email}`,
    });
    return NextResponse.json({ ok: true, plan: body.plan });
  }

  const patch: Record<string, unknown> = {};
  if (typeof body.role === "string" && ["admin", "customer"].includes(body.role)) patch.role = body.role;
  if (body.permissions && typeof body.permissions === "object") patch.permissions = body.permissions;
  if (Object.keys(patch).length === 0) return NextResponse.json({ error: "Nada para atualizar" }, { status: 400 });

  // O papel que libera acesso fica no app_metadata; o de profiles é só para exibir.
  if (patch.role) {
    if (body.userId === user.id && patch.role !== "admin")
      return NextResponse.json({ error: "Você não pode tirar o próprio acesso de admin" }, { status: 400 });
    const { data: alvo } = await admin.auth.admin.getUserById(body.userId);
    if (!alvo?.user) return NextResponse.json({ error: "Usuário não encontrado" }, { status: 404 });
    const { error: papelErr } = await admin.auth.admin.updateUserById(body.userId, {
      app_metadata: { ...alvo.user.app_metadata, role: patch.role === "admin" ? "admin" : null },
    });
    if (papelErr) return NextResponse.json({ error: papelErr.message }, { status: 500 });
  }

  const { error } = await admin.from("profiles").update(patch).eq("id", body.userId);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ ok: true });
}

// Remove um usuário da plataforma (apaga a conta de auth; dados em cascata).
// Libera o e-mail para um novo cadastro. Apenas admins. Não permite auto-remoção.
export async function DELETE(req: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });

  if (!ehAdmin(user)) return NextResponse.json({ error: "Apenas administradores" }, { status: 403 });

  const body = await req.json().catch(() => null);
  if (!body?.userId) return NextResponse.json({ error: "userId obrigatório" }, { status: 400 });
  if (body.userId === user.id) return NextResponse.json({ error: "Você não pode remover a si mesmo" }, { status: 400 });

  const admin = createAdminClient();
  const { error } = await admin.auth.admin.deleteUser(body.userId);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ ok: true });
}
