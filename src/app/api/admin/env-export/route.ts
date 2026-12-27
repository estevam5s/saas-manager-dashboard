import { authenticateAdmin, unauthorized } from "@/lib/admin-auth";
import { abrir } from "@/lib/cifra-cofre";
import { createAdminClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, x-admin-key",
};
export function OPTIONS() {
  return new Response(null, { status: 204, headers: cors });
}

// Exporta TODAS as variáveis de ambiente de TODOS os SaaS (secrets incluídos).
// ?format=json (padrão) | env (blocos .env por SaaS). Somente admin.
export async function GET(req: Request) {
  if (!(await authenticateAdmin(req))) return unauthorized();
  const admin = createAdminClient();
  const url = new URL(req.url);
  const format = url.searchParams.get("format") || "json";

  const [{ data: products }, { data: envs }] = await Promise.all([
    admin.from("saas_products").select("id, slug, name").order("sort_order"),
    admin.from("saas_env_vars").select("product_id, key, value, category, is_secret"),
  ]);

  const bySaas = new Map<string, { slug: string; name: string; vars: any[] }>();
  for (const p of products ?? []) bySaas.set(p.id, { slug: p.slug, name: p.name, vars: [] });
  let total = 0;
  for (const e of abrir<any>(envs)) {
    const s = bySaas.get(e.product_id);
    if (s) {
      s.vars.push({ key: e.key, value: e.value, category: e.category, is_secret: e.is_secret });
      total++;
    }
  }
  const list = [...bySaas.values()].filter((s) => s.vars.length > 0);

  if (format === "env") {
    const blocks = list
      .map((s) => `# ===== ${s.name} (${s.slug}) =====\n` + s.vars.map((v) => `${v.key}=${v.value ?? ""}`).join("\n"))
      .join("\n\n");
    return new Response(blocks + "\n", {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Content-Disposition": 'attachment; filename="all-saas.env"',
        ...cors,
      },
    });
  }

  return Response.json({ saas: list.length, total_vars: total, items: list }, { headers: cors });
}
