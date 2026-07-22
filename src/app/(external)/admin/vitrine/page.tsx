import { createAdminClient } from "@/lib/supabase/server";

import { VitrineExperience } from "../../vitrine/_components/vitrine-experience";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Vitrine de SaaS (admin)",
  description: "Catálogo administrativo de todos os SaaS do ecossistema.",
};

const COLS =
  "slug,name,description,category,status,image_url,domain,vercel_url,repo_url,monthly_price,yearly_price,lifetime_price,clients,views,created_at,social";

export default async function AdminVitrinePage() {
  const admin = createAdminClient();
  const { data } = await admin.from("saas_products").select(COLS).order("sort_order", { ascending: true });
  const products = ((data ?? []) as any[])
    .filter((p) => p.status === "ativo")
    .sort((a, b) => Number(!!b.social?.vitrine_featured) - Number(!!a.social?.vitrine_featured));

  return <VitrineExperience products={products} owner={{ kind: "admin", label: "admin" }} />;
}
