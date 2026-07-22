import type { MetadataRoute } from "next";
export default function sitemap(): MetadataRoute.Sitemap {
  const base = "https://saas-manager-three.vercel.app";
  const now = new Date();
  return ["", "/termos", "/privacidade"].map((p) => ({
    url: `${base}${p}`, lastModified: now, changeFrequency: "weekly" as const, priority: p === "" ? 1 : 0.5,
  }));
}
