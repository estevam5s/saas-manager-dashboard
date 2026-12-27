import { lerPainel } from "@/lib/painel-server";
import { getCurrentPlan } from "@/lib/plan";

import { Bento } from "./_components/bento";
import { GrowthInsights } from "./_components/growth-insights";
import { SaasMetricsTable } from "./_components/saas-metrics-table";

export const dynamic = "force-dynamic";
export const metadata = { title: "Visão geral" };

export default async function Page() {
  const [painel, plano] = await Promise.all([lerPainel(), getCurrentPlan()]);
  return (
    <div className="@container/main flex flex-col gap-3">
      <Bento painel={painel} />
      {painel.sistemas.length > 0 && (
        <SaasMetricsTable sistemas={painel.sistemas} lidoEm={painel.lidoEm} admin={painel.admin} />
      )}
      {/* Funil e churn fazem parte dos planos pagos: quem não tem o plano vê o convite. */}
      {!painel.admin && <GrowthInsights planSlug={plano.slug} />}
    </div>
  );
}
