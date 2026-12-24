import { createClient } from "@/lib/supabase/server";

import { FinanceCharts } from "./_components/finance-charts";
import { SaasFinanceOverview } from "./_components/saas-finance-overview";

export const dynamic = "force-dynamic";

export default async function Page() {
  const supabase = await createClient();
  const { data } = await supabase.from("saas_finances").select("type,category,amount,date").limit(5000);
  const rows = data ?? [];

  const months: string[] = [];
  const now = new Date();
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    months.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`);
  }
  const monthAgg = new Map(months.map((m) => [m, { receita: 0, despesa: 0 }]));
  const catAgg = new Map<string, number>();
  for (const r of rows as any[]) {
    const m = (r.date as string)?.slice(0, 7);
    const amt = Number(r.amount || 0);
    if (m && monthAgg.has(m)) {
      const o = monthAgg.get(m)!;
      if (r.type === "receita") o.receita += amt;
      else o.despesa += amt;
    }
    if (r.type !== "receita") catAgg.set(r.category || "outro", (catAgg.get(r.category || "outro") ?? 0) + amt);
  }
  const byMonth = months.map((m) => {
    const o = monthAgg.get(m)!;
    return { name: new Date(m + "-01").toLocaleDateString("pt-BR", { month: "short" }), receita: o.receita, despesa: o.despesa, lucro: o.receita - o.despesa };
  });
  const byCategory = [...catAgg.entries()].sort((a, b) => b[1] - a[1]).map(([name, value]) => ({ name, value }));

  return (
    <div className="@container/main flex flex-col gap-4 md:gap-6">
      <SaasFinanceOverview />
      <FinanceCharts byMonth={byMonth} byCategory={byCategory} />
    </div>
  );
}
