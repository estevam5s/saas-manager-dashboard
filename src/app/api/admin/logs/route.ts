import { authenticateAdmin, unauthorized } from "@/lib/admin-auth";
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

// Logs de atividade de todo o sistema (com nome do SaaS).
export async function GET(req: Request) {
  if (!(await authenticateAdmin(req))) return unauthorized();
  const admin = createAdminClient();
  const url = new URL(req.url);
  const limit = Math.min(500, Number(url.searchParams.get("limit")) || 100);

  const [{ data: logs }, { data: products }] = await Promise.all([
    admin.from("saas_logs").select("*").order("created_at", { ascending: false }).limit(limit),
    admin.from("saas_products").select("id, slug, name").neq("status", "arquivado"),
  ]);
  const byId = new Map<string, { id: string; slug: string; name: string }>((products ?? []).map((p: any) => [p.id, p]));
  const items = (logs ?? []).map((l: any) => ({
    ...l,
    saas: l.product_id ? byId.get(l.product_id)?.name || null : null,
    slug: l.product_id ? byId.get(l.product_id)?.slug || null : null,
  }));
  return Response.json({ count: items.length, items }, { headers: cors });
}
