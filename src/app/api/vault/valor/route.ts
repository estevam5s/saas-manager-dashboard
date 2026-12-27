import { NextResponse } from "next/server";

import { decifrar } from "@/lib/cifra-cofre";
import { soAdmin } from "@/lib/so-admin";
import { createAdminClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

// Entrega UM segredo por vez, e anota quem viu e quando. A página do cofre não recebe nenhum.
export async function POST(req: Request) {
  const p = await soAdmin(req, "cofre-ver", 40);
  if ("erro" in p) return p.erro;
  const { origem, id, acao } = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  if (typeof id !== "string" || !/^[0-9a-f-]{1,40}$/i.test(id) || (origem !== "sistema" && origem !== "infra"))
    return NextResponse.json({ error: "pedido inválido" }, { status: 400 });

  const db = createAdminClient();
  let valor: string | null = null;
  let nome = "";
  let produto: string | null = null;
  if (origem === "sistema") {
    const { data } = await db.from("saas_env_vars").select("key,value,product_id").eq("id", id).maybeSingle();
    if (data) [valor, nome, produto] = [decifrar(data.value), data.key, data.product_id];
  } else {
    const { data } = await db.from("vault_infra").select("service,label,value").eq("id", id).maybeSingle();
    if (data) [valor, nome] = [decifrar(data.value), `${data.service}, ${data.label}`];
  }
  if (valor == null) return NextResponse.json({ error: "não encontrado" }, { status: 404 });
  const { error } = await db.from("saas_logs").insert({
    product_id: produto,
    action: acao === "copiar" ? "cofre.copiou" : "cofre.viu",
    detail: `${p.user.email ?? p.user.id}: ${nome}`,
  });
  // Sem registro, sem segredo.
  if (error) return NextResponse.json({ error: "Não consegui registrar o acesso." }, { status: 500 });
  return NextResponse.json({ valor }, { headers: { "Cache-Control": "no-store" } });
}
