import { NextResponse } from "next/server";

import { cifrar, decifrar } from "@/lib/cifra-cofre";
import { CHAVE_VALIDA, ehSegredo, grupoDe, mascarar, veioCifrado } from "@/lib/cofre";
import { soAdmin } from "@/lib/so-admin";
import { createAdminClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
const UUID = /^[0-9a-f]{8}-[0-9a-f-]{27}$/i;

// Lista as chaves de um sistema para a tela dele. Segredo sai só com a máscara.
export async function GET(req: Request) {
  const p = await soAdmin(req, "cofre-listar", 120);
  if ("erro" in p) return p.erro;
  const produto = new URL(req.url).searchParams.get("produto") ?? "";
  if (!UUID.test(produto)) return NextResponse.json({ error: "produto inválido" }, { status: 400 });
  const { data, error } = await createAdminClient()
    .from("saas_env_vars")
    .select("id,key,value,category,is_secret")
    .eq("product_id", produto)
    .order("category");
  if (error) return NextResponse.json({ error: "O banco não respondeu." }, { status: 502 });
  const chaves = (data ?? []).map(
    (l: { id: string; key: string; value: string | null; category: string; is_secret: boolean }) => {
      const valor = decifrar(l.value) ?? "";
      const segredo = l.is_secret || ehSegredo(l.key);
      return {
        id: l.id,
        key: l.key,
        category: l.category,
        is_secret: segredo,
        value: valor && segredo ? mascarar(valor) : valor,
        inutil: veioCifrado(valor),
      };
    },
  );
  return NextResponse.json({ chaves }, { headers: { "Cache-Control": "no-store" } });
}

// Grava ou troca uma chave de um sistema.
export async function POST(req: Request) {
  const p = await soAdmin(req, "cofre-gravar", 30);
  if ("erro" in p) return p.erro;
  const { produto, chave, valor } = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const v = typeof valor === "string" ? valor.trim() : "";
  if (typeof produto !== "string" || !UUID.test(produto) || typeof chave !== "string" || !CHAVE_VALIDA.test(chave))
    return NextResponse.json(
      { error: "Use o nome da variável em maiúsculas, como STRIPE_SECRET_KEY." },
      { status: 400 },
    );
  if (!v || v.length > 8000) return NextResponse.json({ error: "Cole o valor da chave." }, { status: 400 });

  const db = createAdminClient();
  const { data: prod } = await db.from("saas_products").select("id,name,owner_id").eq("id", produto).maybeSingle();
  if (!prod) return NextResponse.json({ error: "sistema não encontrado" }, { status: 404 });
  const { data: antiga } = await db
    .from("saas_env_vars")
    .select("id")
    .eq("product_id", produto)
    .eq("key", chave)
    .limit(1);
  const segredo = ehSegredo(chave);
  let value: string;
  try {
    value = segredo ? cifrar(v) : v;
  } catch {
    return NextResponse.json({ error: "O servidor está sem a chave do cofre. Nada foi gravado." }, { status: 503 });
  }
  const linha = { value, category: grupoDe(chave), is_secret: segredo };
  const { error } = antiga?.[0]
    ? await db.from("saas_env_vars").update({ value, is_secret: segredo }).eq("id", antiga[0].id)
    : await db.from("saas_env_vars").insert({ product_id: produto, owner_id: prod.owner_id, key: chave, ...linha });
  if (error) return NextResponse.json({ error: "O banco recusou a gravação." }, { status: 400 });
  await db.from("saas_logs").insert({
    product_id: produto,
    action: antiga?.[0] ? "cofre.trocou" : "cofre.criou",
    detail: `${p.user.email ?? p.user.id}: ${chave}`,
  });
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: Request) {
  const p = await soAdmin(req, "cofre-gravar", 30);
  if ("erro" in p) return p.erro;
  const { id } = (await req.json().catch(() => ({}))) as { id?: unknown };
  if (typeof id !== "string" || !UUID.test(id)) return NextResponse.json({ error: "id inválido" }, { status: 400 });
  const db = createAdminClient();
  const { data, error } = await db.from("saas_env_vars").delete().eq("id", id).select("key,product_id").maybeSingle();
  if (error || !data) return NextResponse.json({ error: "não encontrada" }, { status: 404 });
  await db.from("saas_logs").insert({
    product_id: data.product_id,
    action: "cofre.apagou",
    detail: `${p.user.email ?? p.user.id}: ${data.key}`,
  });
  return NextResponse.json({ ok: true });
}
