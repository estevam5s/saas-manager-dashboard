import { createClient } from "@/lib/supabase/server";

import { IncidentsManager } from "./_components/incidents-manager";

export default async function Page() {
  const supabase = await createClient();
  const { data } = await supabase.from("incidents").select("*").order("created_at", { ascending: false });

  return (
    <div className="@container/main flex flex-col gap-4 md:gap-6">
      <IncidentsManager incidents={data ?? []} />
    </div>
  );
}
