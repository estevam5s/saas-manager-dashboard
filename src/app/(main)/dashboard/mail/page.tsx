import { createClient } from "@/lib/supabase/server";

import { CampaignsManager } from "./_components/campaigns-manager";

export default async function Page() {
  const supabase = await createClient();
  const [{ data: campaigns }, { count }] = await Promise.all([
    supabase.from("campaigns").select("*").order("created_at", { ascending: false }),
    supabase.from("profiles").select("id", { count: "exact", head: true }),
  ]);
  return <CampaignsManager initial={campaigns ?? []} audienceCount={count ?? 0} />;
}
