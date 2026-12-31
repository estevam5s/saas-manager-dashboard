import { NextResponse } from "next/server";

import { diaSP } from "@/lib/formatos";
import { ehAdmin } from "@/lib/papel";
import { createAdminClient, createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export type ResumoMenu = {
  noAr: number;
  medidos: number;
  /** Número ao lado de cada rota. `alerta` pinta de vermelho. */
  contagem: Record<string, { n: number; alerta?: boolean }>;
};

/** Os números do menu. Cliente recebe só os dos próprios sistemas, pela regra do banco. */
export async function GET() {
  const sessao = await createClient();
  const {
    data: { user },
  } = await sessao.auth.getUser();
  if (!user) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });
  const admin = ehAdmin(user);
  const db: typeof sessao = admin ? createAdminClient() : sessao;
  const { data } = await db.from("saas_products").select("online:social->portal->online").neq("status", "arquivado");
  const produtos = (data ?? []) as { online: boolean | null }[];
  const medidos = produtos.filter((p) => p.online != null);
  const contagem: ResumoMenu["contagem"] = { "/dashboard/products": { n: produtos.length } };
  if (admin) {
    const contar = (t: string) => db.from(t).select("*", { count: "exact", head: true });
    const [opinioes, mensagens, ofertas, vencidas, usuarios] = await Promise.all([
      contar("feedback"),
      contar("contact_messages"),
      contar("saas_offers").eq("active", true),
      contar("invoices").eq("status", "enviada").lt("due_date", diaSP()),
      contar("profiles"),
    ]);
    contagem["/dashboard/feedback"] = { n: opinioes.count ?? 0 };
    contagem["/dashboard/crm"] = { n: mensagens.count ?? 0 };
    contagem["/dashboard/offers"] = { n: ofertas.count ?? 0 };
    contagem["/dashboard/invoice"] = { n: vencidas.count ?? 0, alerta: true };
    contagem["/dashboard/users"] = { n: usuarios.count ?? 0 };
  }
  return NextResponse.json({ noAr: medidos.filter((p) => p.online).length, medidos: medidos.length, contagem } satisfies ResumoMenu, {
    headers: { "Cache-Control": "private, no-store" },
  });
}
