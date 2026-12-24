import { AlertTriangle, CheckCircle2, HardDriveDownload, KeyRound, Server } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { createClient } from "@/lib/supabase/server";

import { BackupsClient } from "./_components/backups-client";

export const dynamic = "force-dynamic";

type SystemRow = {
  id: string;
  name: string;
  rel: string;
  group: string;
  package: string | null;
  has_credentials: boolean;
  size_bytes: number;
};

async function fetchSystems() {
  const base = process.env.BACKUP_API_URL;
  const token = process.env.BACKUP_API_TOKEN;
  if (!base || !token)
    return {
      error: "Backup API não configurada (BACKUP_API_URL / BACKUP_API_TOKEN).",
      systems: [] as SystemRow[],
      total: 0,
      count: 0,
    };
  try {
    const r = await fetch(`${base}/api/systems`, { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" });
    if (!r.ok) return { error: `VPS respondeu ${r.status}`, systems: [], total: 0, count: 0 };
    const d = await r.json();
    return {
      error: null as string | null,
      systems: (d.systems ?? []) as SystemRow[],
      total: d.total_bytes ?? 0,
      count: d.count ?? 0,
    };
  } catch (e: any) {
    return { error: `VPS inacessível: ${e.message}`, systems: [], total: 0, count: 0 };
  }
}

const mb = (b: number) => `${(b / 1024 / 1024).toFixed(1)} MB`;

export default async function BackupsPage() {
  const supabase = await createClient();
  const [{ error, systems, total, count }, { data: products }] = await Promise.all([
    fetchSystems(),
    supabase.from("saas_products").select("slug, name, category, repo_url, social").neq("status", "arquivado"),
  ]);

  // mapeia rel/name → produto (para categoria/repo) via social.local_dir
  const byDir = new Map<string, any>();
  const byName = new Map<string, any>();
  for (const p of products ?? []) {
    const ld = p.social?.local_dir;
    if (ld)
      byDir.set(
        ld
          .replace(/\/plataforma\/.*$/, "")
          .split("/")
          .pop(),
        p,
      );
    byName.set(p.slug, p);
  }
  const enriched = systems.map((s) => {
    const prod = byDir.get(s.name) || byName.get(s.name);
    return {
      ...s,
      category: prod?.category ?? null,
      repo_url: prod?.repo_url ?? null,
      product_name: prod?.name ?? null,
    };
  });
  const withCred = enriched.filter((s) => s.has_credentials).length;

  return (
    <div className="@container/main flex flex-col gap-4 md:gap-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl tracking-tight">
          <Server className="size-6" /> Backups na VPS
        </h1>
        <p className="text-muted-foreground text-sm">
          Cópia completa dos sistemas SaaS na sua VPS (com credenciais). Baixe qualquer sistema como .tar.gz.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Sistemas backupeados</CardDescription>
            <CardTitle className="text-3xl">{count}</CardTitle>
          </CardHeader>
          <CardContent className="text-muted-foreground text-xs">em /opt/sistemas-saas-backup</CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Tamanho total</CardDescription>
            <CardTitle className="text-3xl">{mb(total)}</CardTitle>
          </CardHeader>
          <CardContent className="text-muted-foreground text-xs">sem node_modules/.next</CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Com credenciais</CardDescription>
            <CardTitle className="text-3xl">{withCred}</CardTitle>
          </CardHeader>
          <CardContent className="text-muted-foreground text-xs">Supabase, Stripe, Google Auth…</CardContent>
        </Card>
      </div>

      {error ? (
        <Card>
          <CardContent className="flex items-center gap-3 py-6 text-sm">
            <AlertTriangle className="size-5 text-amber-500" /> {error}
          </CardContent>
        </Card>
      ) : (
        <BackupsClient systems={enriched} />
      )}
    </div>
  );
}
