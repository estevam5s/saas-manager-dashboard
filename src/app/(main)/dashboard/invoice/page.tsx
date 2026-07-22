import { createClient } from "@/lib/supabase/server";

import { InvoicesManager } from "./_components/invoices-manager";

export default async function Page() {
  const supabase = await createClient();
  const { data } = await supabase.from("invoices").select("*").order("created_at", { ascending: false });

  return (
    <div className="@container/main flex flex-col gap-4 md:gap-6">
      <InvoicesManager invoices={data ?? []} />
    </div>
  );
}
