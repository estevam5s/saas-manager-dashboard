import { createClient } from "@/lib/supabase/server";

import { SaasVisits } from "./_components/saas-visits";
import { VisitsCharts } from "./_components/visits-charts";
import { VisitsMap } from "./_components/visits-map";

export const dynamic = "force-dynamic";

export default async function Page() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("visits")
    .select("country,device,referrer,created_at")
    .order("created_at", { ascending: false })
    .limit(10000);

  const visits = data ?? [];
  const tally = (key: string) => {
    const m = new Map<string, number>();
    for (const v of visits as any[]) {
      const k = (v[key] as string) || "—";
      m.set(k, (m.get(k) ?? 0) + 1);
    }
    return [...m.entries()].sort((a, b) => b[1] - a[1]);
  };

  const mapData = tally("country").filter(([c]) => c !== "—").map(([cc, count]) => ({ cc, count }));
  const byCountry = tally("country").filter(([c]) => c !== "—").slice(0, 8).map(([name, value]) => ({ name, value }));
  const byDevice = tally("device").map(([name, value]) => ({ name, value }));
  const bySource = tally("referrer").slice(0, 6).map(([name, value]) => ({
    name: name === "—" ? "Direto" : name.replace(/^https?:\/\//, "").split("/")[0].slice(0, 18),
    value,
  }));

  const dayMap = new Map<string, number>();
  for (let i = 29; i >= 0; i--) dayMap.set(new Date(Date.now() - i * 864e5).toISOString().slice(5, 10), 0);
  for (const v of visits as any[]) {
    const d = new Date(v.created_at).toISOString().slice(5, 10);
    if (dayMap.has(d)) dayMap.set(d, (dayMap.get(d) ?? 0) + 1);
  }
  const byDay = [...dayMap.entries()].map(([name, value]) => ({ name, value }));

  return (
    <div className="@container/main flex flex-col gap-4 md:gap-6">
      <VisitsMap data={mapData} />
      <VisitsCharts byCountry={byCountry} byDevice={byDevice} bySource={bySource} byDay={byDay} />
      <SaasVisits />
    </div>
  );
}
