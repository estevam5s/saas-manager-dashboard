import { MeusDados } from "@/components/meus-dados";
import { createClient } from "@/lib/supabase/server";

import { PlansCheckout } from "./_components/plans-checkout";

export const metadata = { title: "Planos" };

export default async function Page() {
  const supabase = await createClient();
  const [{ data: plans }, { data: sub }] = await Promise.all([
    supabase.from("plans").select("*").order("sort_order", { ascending: true }),
    supabase
      .from("subscriptions")
      .select("plan_slug,status,billing_cycle,current_period_end,trial_end,cancel_at_period_end,stripe_customer_id")
      .maybeSingle(),
  ]);

  const currentPlan = (plans ?? []).find((p) => p.slug === sub?.plan_slug);

  return (
    <div className="@container/main flex flex-col gap-3">
      <PlansCheckout plans={plans ?? []} subscription={sub ?? null} currentPlanName={currentPlan?.name} />
      <MeusDados />
    </div>
  );
}
