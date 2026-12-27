import { abrir } from "@/lib/cifra-cofre";
import { createAdminClient, createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

async function projectQuery(ref: string, token: string, sql: string) {
  try {
    const res = await fetch(`https://api.supabase.com/v1/projects/${ref}/database/query`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ query: sql }),
      cache: "no-store",
    });
    if (!res.ok) return null;
    const rows = await res.json();
    return Array.isArray(rows) ? rows[0] : null;
  } catch {
    return null;
  }
}

// Atualiza clientes (auth.users) de cada SaaS usando o token de gerenciamento salvo.
export async function POST() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if ((user?.app_metadata as any)?.role !== "admin") {
    return Response.json({ error: "forbidden" }, { status: 403 });
  }

  const admin = createAdminClient();
  const { data: products } = await admin
    .from("saas_products")
    .select("id,slug,supabase_ref")
    .neq("status", "arquivado");
  const { data: envs } = await admin
    .from("saas_env_vars")
    .select("product_id,key,value")
    .in("key", ["SUPABASE_MGMT_TOKEN", "STRIPE_SECRET_KEY", "STRIPE_APP"]);
  const byProduct = new Map<string, Record<string, string>>();
  for (const e of abrir(envs) as any[]) {
    const m = byProduct.get(String(e.product_id)) ?? {};
    m[e.key] = String(e.value);
    byProduct.set(String(e.product_id), m);
  }

  const results: any[] = [];
  for (const p of (products ?? []) as any[]) {
    const env = byProduct.get(String(p.id)) ?? {};
    const patch: Record<string, any> = {};

    // Clientes reais (auth.users) via token de gerenciamento
    if (env.SUPABASE_MGMT_TOKEN && p.supabase_ref) {
      const users = await projectQuery(
        p.supabase_ref,
        env.SUPABASE_MGMT_TOKEN,
        "select count(*)::int n from auth.users",
      );
      if (users?.n != null) patch.clients = users.n;
    }

    // MRR real via Stripe daquele SaaS, FILTRADO por metadata.app (conta compartilhada)
    if (env.STRIPE_SECRET_KEY) {
      const mrr = await stripeMrr(env.STRIPE_SECRET_KEY, env.STRIPE_APP || p.slug);
      if (mrr != null) patch.monthly_revenue = Number(mrr.toFixed(2));
    }

    if (Object.keys(patch).length) await admin.from("saas_products").update(patch).eq("id", p.id);
    results.push({ slug: p.slug, ...patch, skipped: Object.keys(patch).length === 0 });
  }

  return Response.json({ ok: true, updated: results });
}

// MRR filtrado por metadata.app via Search API (conta Stripe é compartilhada entre os SaaS).
async function stripeMrr(key: string, app: string): Promise<number | null> {
  try {
    let mrr = 0;
    let page: string | undefined;
    for (let i = 0; i < 20; i++) {
      const q = encodeURIComponent(`metadata['app']:'${app}' AND status:'active'`);
      const url = `https://api.stripe.com/v1/subscriptions/search?query=${q}&limit=100&expand[]=data.items.data.price${page ? `&page=${page}` : ""}`;
      const res = await fetch(url, { headers: { Authorization: `Bearer ${key}` }, cache: "no-store" });
      if (!res.ok) return null;
      const d: any = await res.json();
      for (const s of d.data ?? []) {
        for (const it of s.items?.data ?? []) {
          const amt = (it.price?.unit_amount ?? 0) / 100;
          const interval = it.price?.recurring?.interval ?? "month";
          mrr += (interval === "year" ? amt / 12 : amt) * (it.quantity ?? 1);
        }
      }
      if (!d.next_page) break;
      page = d.next_page;
    }
    return mrr;
  } catch {
    return null;
  }
}
