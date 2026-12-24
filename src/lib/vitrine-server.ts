// biome-ignore lint/correctness/noUndeclaredDependencies: "server-only" vem junto com o Next
import "server-only";

import { createAdminClient } from "@/lib/supabase/server";
import { COLUNAS_VITRINE, paraSistema, type Sistema } from "@/lib/vitrine";

export async function lerVitrine(): Promise<{ sistemas: Sistema[]; falhou: boolean }> {
  const { data, error } = await createAdminClient()
    .from("saas_products")
    .select(COLUNAS_VITRINE)
    .eq("status", "ativo")
    .order("sort_order", { ascending: true })
    .order("name", { ascending: true });
  return { sistemas: (data ?? []).map(paraSistema), falhou: !!error };
}
