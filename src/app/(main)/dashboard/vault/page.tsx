import { redirect } from "next/navigation";

import { abrir } from "@/lib/cifra-cofre";
import { ehSegredo, grupoDe, mascarar, veioCifrado } from "@/lib/cofre";
import { ehAdmin } from "@/lib/papel";
import { createAdminClient, createClient } from "@/lib/supabase/server";

import { type AcessoCofre, type InfraCofre, type SistemaCofre, VaultClient } from "./_components/vault-client";

export const dynamic = "force-dynamic";
export const metadata = { title: "Cofre" };

type LinhaEnv = { id: string; product_id: string; key: string; value: string | null; created_at: string | null };

/** Nenhum segredo sai daqui: a tela recebe a máscara e pede o valor, um por vez, a /api/vault/valor. */
export default async function VaultPage() {
  const {
    data: { user },
  } = await (await createClient()).auth.getUser();
  if (!user) redirect("/auth/v1/login");
  if (!ehAdmin(user)) redirect("/dashboard/default");

  const db = createAdminClient();
  const { data: produtos } = await db
    .from("saas_products")
    .select("id,slug,name,category,supabase_ref,stripe_account,vercel_url,image_url")
    .neq("status", "arquivado")
    .order("name");
  const ids = (produtos ?? []).map((p: { id: string }) => p.id);
  const [{ data: env }, { data: infra }, { data: logs }] = await Promise.all([
    db
      .from("saas_env_vars")
      .select("id,product_id,key,value,created_at")
      .in("product_id", ids)
      .order("key")
      .limit(1000),
    db.from("vault_infra").select("id,category,service,label,value,kind,url").order("sort"),
    db
      .from("saas_logs")
      .select("id,action,detail,created_at")
      .like("action", "cofre.%")
      .order("created_at", { ascending: false })
      .limit(60),
  ]);

  const por = new Map<string, LinhaEnv[]>();
  for (const e of abrir(env as LinhaEnv[] | null)) por.set(e.product_id, [...(por.get(e.product_id) ?? []), e]);
  // biome-ignore lint/suspicious/noExplicitAny: linha crua do Supabase
  const sistemas: SistemaCofre[] = (produtos ?? []).map((p: any) => ({
    id: p.id,
    slug: p.slug,
    nome: p.name,
    area: p.category ?? "Outros",
    url: p.vercel_url ?? null,
    icone: p.image_url ?? null,
    ref: p.supabase_ref ?? null,
    chaves: (por.get(p.id) ?? [])
      .filter((e) => e.value)
      .map((e) => {
        const segredo = ehSegredo(e.key);
        return {
          id: e.id,
          chave: e.key,
          grupo: grupoDe(e.key),
          segredo,
          valor: segredo ? mascarar(e.value ?? "") : (e.value ?? ""),
          em: e.created_at,
          inutil: veioCifrado(e.value ?? ""),
        };
      }),
  }));
  // biome-ignore lint/suspicious/noExplicitAny: linha crua do Supabase
  const servicos: InfraCofre[] = abrir(infra).map((r: any) => ({
    id: String(r.id),
    categoria: r.category,
    servico: r.service,
    rotulo: r.label,
    segredo: r.kind === "secret",
    valor: r.kind === "secret" ? mascarar(r.value ?? "") : (r.value ?? ""),
    url: r.url || (/^https?:\/\//.test(r.value ?? "") && r.kind !== "secret" ? r.value : null),
  }));
  return <VaultClient sistemas={sistemas} infra={servicos} acessos={(logs ?? []) as AcessoCofre[]} />;
}
