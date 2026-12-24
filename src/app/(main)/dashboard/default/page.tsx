import { getCurrentPlan } from "@/lib/plan";

import { ExtraCharts } from "./_components/extra-charts";
import { GrowthInsights } from "./_components/growth-insights";
import { MetricCards } from "./_components/metric-cards";
import { OperacaoSistemas } from "./_components/operacao-sistemas";
import { RevenueChartSection } from "./_components/revenue-chart-section";
import { SaasActivity } from "./_components/saas-activity";
import { SaasMetricsTable } from "./_components/saas-metrics-table";
import { SaasProducts } from "./_components/saas-products";

export default async function Page() {
  const plan = await getCurrentPlan();
  return (
    <div className="@container/main sxp-page flex flex-col gap-4 md:gap-6">
      <MetricCards />
      <RevenueChartSection />
      <SaasMetricsTable />
      <SaasProducts />
      <GrowthInsights planSlug={plan.slug} isAdmin={plan.isAdmin} />
      <SaasActivity />
      <OperacaoSistemas />
      <ExtraCharts />
    </div>
  );
}
