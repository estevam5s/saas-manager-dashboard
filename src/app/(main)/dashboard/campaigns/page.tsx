import { createCampaignsClient, UTM_TEMPLATE } from "@/lib/supabase/campaigns";
import { createAdminClient } from "@/lib/supabase/server";

import { CampaignsManager } from "./_components/campaigns-manager";

export const metadata = { title: "Campanhas" };
export const dynamic = "force-dynamic";

export default async function Page() {
  const admin = createAdminClient();
  const campaignsDb = createCampaignsClient();

  const [{ data: products }, { data: campaigns }] = await Promise.all([
    admin
      .from("saas_products")
      .select("slug,name,category,status,vercel_url,supabase_ref,monthly_revenue,clients")
      .neq("status", "arquivado")
      .order("sort_order", { ascending: true }),
    campaignsDb.from("campaigns").select("*").order("created_at", { ascending: false }),
  ]);

  return (
    <div className="@container/main">
      <CampaignsManager products={products ?? []} campaigns={campaigns ?? []} utmTemplate={UTM_TEMPLATE} />
    </div>
  );
}
