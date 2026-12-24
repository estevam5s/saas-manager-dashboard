import type { MetadataRoute } from "next";

import { lerVitrine } from "@/lib/vitrine-server";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = "https://manager.sysresearch.com.br";
  const { sistemas } = await lerVitrine().catch(() => ({ sistemas: [] }));
  return [
    ...["", "/vitrine", "/termos", "/privacidade"].map((p) => ({
      url: `${base}${p}`,
      changeFrequency: "weekly" as const,
    })),
    ...sistemas.map((s) => ({ url: `${base}/vitrine/${s.slug}`, changeFrequency: "weekly" as const })),
  ];
}
