import { createAdminClient } from "@/lib/supabase/server";

import { VitrineExperience } from "../../vitrine/_components/vitrine-experience";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ user: string }> }) {
  const { user } = await params;
  return {
    title: `Vitrine de SaaS · ${user}`,
    description: `Sistemas SaaS apresentados por ${user}.`,
    openGraph: { title: `Vitrine de ${user}`, description: "Sistemas SaaS prontos para o seu negócio.", type: "website" },
  };
}

const COLS =
  "slug,name,description,category,status,image_url,domain,vercel_url,repo_url,monthly_price,yearly_price,lifetime_price,clients,views,created_at,social";

export default async function UserVitrinePage({ params }: { params: Promise<{ user: string }> }) {
  const { user } = await params;
  const admin = createAdminClient();
  const { data } = await admin.from("saas_products").select(COLS).order("sort_order", { ascending: true });
  const products = ((data ?? []) as any[])
    .filter((p) => p.status === "ativo")
    .sort((a, b) => Number(!!b.social?.vitrine_featured) - Number(!!a.social?.vitrine_featured));

  return <VitrineExperience products={products} owner={{ kind: "user", label: user }} />;
}
