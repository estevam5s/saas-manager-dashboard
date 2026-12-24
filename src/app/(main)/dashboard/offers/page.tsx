import { createClient } from "@/lib/supabase/server";

import { OffersManager } from "./_components/offers-manager";

export default async function Page() {
  const supabase = await createClient();
  const [{ data: offers }, { data: products }] = await Promise.all([
    supabase.from("saas_offers").select("*").order("created_at", { ascending: false }),
    supabase
      .from("saas_products")
      .select("id,name")
      .neq("status", "arquivado")
      .order("sort_order", { ascending: true }),
  ]);

  return (
    <div className="@container/main flex flex-col gap-4 md:gap-6">
      <OffersManager offers={offers ?? []} products={products ?? []} />
    </div>
  );
}
