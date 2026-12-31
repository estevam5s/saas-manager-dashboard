import { createClient } from "@/lib/supabase/server";

import { OffersManager } from "./_components/offers-manager";

export const metadata = { title: "Ofertas" };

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
    <div className="@container/main">
      <OffersManager offers={offers ?? []} products={products ?? []} />
    </div>
  );
}
