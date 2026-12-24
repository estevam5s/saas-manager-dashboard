import { createClient } from "@/lib/supabase/server";

export const PLAN_RANK: Record<string, number> = {
  gratuito: 0,
  essencial: 1,
  crescimento: 2,
  enterprise: 3,
};

export type CurrentPlan = {
  isAdmin: boolean;
  slug: string;
  name: string;
  status: string;
  limits: Record<string, number>;
  features: string[];
  saasLimit: number | null; // null = ilimitado
  saasUsed: number;
  canAddSaas: boolean;
};

// Lê o plano do usuário logado + uso de produtos (para gating).
export async function getCurrentPlan(): Promise<CurrentPlan> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const isAdmin = (user?.app_metadata as any)?.role === "admin";

  const [{ data: sub }, { count }] = await Promise.all([
    supabase.from("subscriptions").select("plan_slug,status").maybeSingle(),
    supabase.from("saas_products").select("id", { count: "exact", head: true }).neq("status", "arquivado"),
  ]);

  const slug = sub?.plan_slug ?? "gratuito";
  const { data: plan } = await supabase.from("plans").select("name,limits,features").eq("slug", slug).maybeSingle();

  const limits = (plan?.limits ?? {}) as Record<string, number>;
  // limites muito altos (>=100000) = ilimitado na prática
  const rawSaas = limits.saas;
  const saasLimit = isAdmin || rawSaas == null || Number(rawSaas) >= 100000 ? null : Number(rawSaas);
  const saasUsed = count ?? 0;

  return {
    isAdmin,
    slug,
    name: plan?.name ?? "Gratuito",
    status: sub?.status ?? "active",
    limits,
    features: (plan?.features ?? []) as string[],
    saasLimit,
    saasUsed,
    canAddSaas: isAdmin || saasLimit == null || saasUsed < saasLimit,
  };
}
