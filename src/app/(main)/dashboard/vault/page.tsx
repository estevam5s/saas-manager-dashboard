import { redirect } from "next/navigation";

import { createAdminClient, createClient } from "@/lib/supabase/server";

import { VaultClient } from "./_components/vault-client";

export const dynamic = "force-dynamic";

// Chaves sensíveis relevantes por categoria (para exibir no cofre).
const KEYSETS = {
  supabase: [
    "NEXT_PUBLIC_SUPABASE_URL",
    "SUPABASE_URL",
    "VITE_SUPABASE_URL",
    "NEXT_PUBLIC_SUPABASE_ANON_KEY",
    "SUPABASE_ANON_KEY",
    "VITE_SUPABASE_ANON_KEY",
    "SUPABASE_SERVICE_ROLE",
    "SUPABASE_SERVICE_ROLE_KEY",
    "SUPABASE_ACCESS_TOKEN",
    "SUPABASE_MGMT_TOKEN",
    "SUPABASE_LOGIN",
    "SUPABASE_PASSWORD",
  ],
  stripe: [
    "STRIPE_SECRET_KEY",
    "STRIPE_RESTRICTED_KEY",
    "STRIPE_PUBLISHABLE_KEY",
    "NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY",
    "VITE_STRIPE_PUBLISHABLE_KEY",
    "STRIPE_WEBHOOK_SECRET",
  ],
  oauth: [
    "GOOGLE_CLIENT_ID",
    "NEXT_PUBLIC_GOOGLE_CLIENT_ID",
    "GOOGLE_CLIENT_SECRET",
    "GITHUB_CLIENT_ID",
    "GITHUB_CLIENT_SECRET",
    "FACEBOOK_CLIENT_ID",
    "FACEBOOK_CLIENT_SECRET",
    "MICROSOFT_CLIENT_ID",
    "MICROSOFT_CLIENT_SECRET",
  ],
  turnstile: [
    "NEXT_PUBLIC_TURNSTILE_SITE_KEY",
    "TURNSTILE_SITE_KEY",
    "VITE_TURNSTILE_SITE_KEY",
    "REACT_APP_TURNSTILE_SITE_KEY",
    "TURNSTILE_SECRET_KEY",
  ],
};

export default async function VaultPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
  const isAdmin = !profile?.role || ["admin", "superadmin"].includes(profile.role);
  if (!isAdmin) redirect("/dashboard/default");

  const admin = createAdminClient();
  const [{ data: products }, { data: envRows }, { data: infraRows }] = await Promise.all([
    admin
      .from("saas_products")
      .select("id,slug,name,category,supabase_ref,repo_url,stripe_account,vercel_url,social")
      .neq("status", "arquivado")
      .order("category")
      .order("name"),
    admin.from("saas_env_vars").select("product_id,key,value"),
    admin.from("vault_infra").select("category,service,label,value,kind,url,sort").order("sort"),
  ]);

  const envByProduct = new Map<string, Record<string, string>>();
  for (const e of envRows ?? []) {
    if (!envByProduct.has(e.product_id)) envByProduct.set(e.product_id, {});
    envByProduct.get(e.product_id)![e.key] = e.value;
  }

  const systems = ((products ?? []) as any[]).map((p: any) => {
    const env = envByProduct.get(p.id) ?? {};
    const pick = (keys: string[]) => keys.map((k) => ({ k, v: env[k] })).filter((x) => x.v);
    return {
      id: p.id,
      slug: p.slug,
      name: p.name,
      category: p.category,
      supabase_ref: p.supabase_ref ?? env.SUPABASE_REF ?? null,
      repo_url: p.repo_url,
      stripe_account: p.stripe_account ?? env.STRIPE_APP ?? null,
      vercel_url: p.vercel_url,
      creds: {
        supabase: pick(KEYSETS.supabase),
        stripe: pick(KEYSETS.stripe),
        oauth: pick(KEYSETS.oauth),
        turnstile: pick(KEYSETS.turnstile),
      },
      hasToken: !!(env.SUPABASE_MGMT_TOKEN || env.SUPABASE_ACCESS_TOKEN),
    };
  });

  // Infra (VPS, serviços, bots) vem do banco — tabela vault_infra (RLS: só service role).
  const infra = (infraRows ?? []) as {
    category: string;
    service: string;
    label: string;
    value: string;
    kind: "secret" | "info" | "url";
    url: string | null;
    sort: number;
  }[];

  const stats = {
    systems: systems.length,
    creds: systems.reduce(
      (a, s) => a + s.creds.supabase.length + s.creds.stripe.length + s.creds.oauth.length + s.creds.turnstile.length,
      0,
    ),
    tokens: systems.filter((s) => s.hasToken).length,
    infra: infra.length,
  };

  return <VaultClient systems={systems} infra={infra} stats={stats} />;
}
