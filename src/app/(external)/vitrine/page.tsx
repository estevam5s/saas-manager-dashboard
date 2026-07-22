import { createAdminClient } from "@/lib/supabase/server";

import { VitrineExperience } from "./_components/vitrine-experience";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Vitrine de SaaS · Estevam Souza",
  description: "Conheça os sistemas SaaS desenvolvidos por Estevam Souza — gestão, IA, educação, jurídico e muito mais.",
  openGraph: { title: "Vitrine de SaaS", description: "Sistemas SaaS prontos para o seu negócio.", type: "website" },
};

const COLS =
  "slug,name,description,category,status,image_url,domain,vercel_url,repo_url,monthly_price,yearly_price,lifetime_price,clients,views,created_at,social";

export default async function VitrinePage() {
  const admin = createAdminClient();
  const { data } = await admin.from("saas_products").select(COLS).order("sort_order", { ascending: true });

  const products = ((data ?? []) as any[])
    .filter((p) => p.status === "ativo")
    .sort((a, b) => Number(!!b.social?.vitrine_featured) - Number(!!a.social?.vitrine_featured));

  return <VitrineExperience products={products} owner={{ kind: "public", label: "" }} />;
}
