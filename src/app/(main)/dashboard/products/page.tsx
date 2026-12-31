import { getCurrentPlan } from "@/lib/plan";
import { createClient } from "@/lib/supabase/server";

import { ProductsManager } from "./_components/products-manager";

export const metadata = { title: "Produtos" };

export default async function Page() {
  const supabase = await createClient();
  const [{ data }, plan] = await Promise.all([
    supabase.from("saas_products").select("*").neq("status", "arquivado").order("sort_order", { ascending: true }),
    getCurrentPlan(),
  ]);

  return (
    <div className="@container/main">
      <ProductsManager
        products={data ?? []}
        planName={plan.name}
        planSlug={plan.slug}
        saasLimit={plan.saasLimit}
        saasUsed={plan.saasUsed}
        canAddSaas={plan.canAddSaas}
        isAdmin={plan.isAdmin}
      />
    </div>
  );
}
