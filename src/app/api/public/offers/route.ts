import { createAdminClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET,OPTIONS",
  "Cache-Control": "public, s-maxage=60, stale-while-revalidate=120",
};

export function OPTIONS() {
  return new Response(null, { status: 204, headers: cors });
}

// API pública: ofertas ativas (opcionalmente do app ?app=slug) para o banner dos sites SaaS.
export async function GET(req: Request) {
  const url = new URL(req.url);
  const app = url.searchParams.get("app");
  const admin = createAdminClient();

  let query = admin
    .from("saas_offers")
    .select("title,description,discount_type,discount_value,coupon_code,ends_at,product_id,saas_products(slug)")
    .eq("active", true)
    .order("created_at", { ascending: false });

  const { data } = await query;
  const now = Date.now();
  const offers = (data ?? [])
    .filter((o: any) => !o.ends_at || new Date(o.ends_at).getTime() > now)
    .filter((o: any) => !app || !o.product_id || o.saas_products?.slug === app)
    .map((o: any) => ({
      title: o.title,
      description: o.description,
      discount_type: o.discount_type,
      discount_value: o.discount_value,
      code: o.coupon_code,
      ends_at: o.ends_at,
    }));

  return Response.json({ offers }, { headers: cors });
}
