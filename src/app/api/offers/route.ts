import Stripe from "stripe";

import { createClient, createAdminClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

function stripe() {
  return new Stripe(process.env.STRIPE_SECRET_KEY!, { apiVersion: "2024-06-20" as any, maxNetworkRetries: 2 });
}

async function requireAdmin() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  return (user?.app_metadata as any)?.role === "admin" ? user : null;
}

// Cria uma oferta: gera coupon + promotion_code na Stripe e salva em saas_offers.
export async function POST(req: Request) {
  if (!(await requireAdmin())) return Response.json({ error: "forbidden" }, { status: 403 });
  const body = await req.json().catch(() => ({}));
  const { product_id, title, description, discount_type, discount_value, coupon_code, active, ends_at } = body;
  if (!title) return Response.json({ error: "title_required" }, { status: 400 });

  const admin = createAdminClient();
  const value = Number(discount_value) || 0;
  let code = (coupon_code || "").toUpperCase().replace(/[^A-Z0-9]/g, "") || `OFF${Math.random().toString(36).slice(2, 7).toUpperCase()}`;
  let stripeOk = false;
  let stripeError: string | null = null;

  try {
    const s = stripe();
    const couponParams: Stripe.CouponCreateParams = { name: title.slice(0, 40), metadata: { app: "saas-manager" } };
    if (discount_type === "fixed") { couponParams.amount_off = Math.round(value * 100); couponParams.currency = "brl"; }
    else { couponParams.percent_off = Math.min(100, value || 10); }
    if (ends_at) couponParams.redeem_by = Math.floor(new Date(ends_at).getTime() / 1000);

    const coupon = await s.coupons.create(couponParams);
    // promotion_code legível p/ o usuário digitar no checkout
    const promo = await s.promotionCodes.create({
      coupon: coupon.id, code,
      active: active !== false,
      ...(ends_at ? { expires_at: Math.floor(new Date(ends_at).getTime() / 1000) } : {}),
      metadata: { app: "saas-manager", title },
    } as any);
    code = promo.code;
    stripeOk = true;
  } catch (e: any) {
    stripeError = e.message;
  }

  const payload = {
    product_id: product_id || null, title, description: description || null,
    discount_type: discount_type || "percent", discount_value: value,
    coupon_code: code, active: active !== false,
    ends_at: ends_at ? new Date(ends_at).toISOString() : null,
  };
  const { data, error } = await admin.from("saas_offers").insert(payload).select().single();
  if (error) return Response.json({ error: error.message }, { status: 500 });

  await admin.from("saas_logs").insert({ product_id: product_id || null, action: "offer.created", detail: `${title} (${code})`, level: "info", actor: "admin" });
  return Response.json({ ok: true, offer: data, stripe: stripeOk, code, stripeError });
}

// Atualiza (ativa/desativa) — sincroniza o promotion_code na Stripe.
export async function PATCH(req: Request) {
  if (!(await requireAdmin())) return Response.json({ error: "forbidden" }, { status: 403 });
  const { id, active } = await req.json().catch(() => ({}));
  if (!id) return Response.json({ error: "id_required" }, { status: 400 });
  const admin = createAdminClient();
  const { data: offer } = await admin.from("saas_offers").select("*").eq("id", id).single();
  if (offer?.coupon_code) {
    try {
      const s = stripe();
      const list = await s.promotionCodes.list({ code: offer.coupon_code, limit: 1 });
      if (list.data[0]) await s.promotionCodes.update(list.data[0].id, { active: !!active });
    } catch { /* ignora */ }
  }
  await admin.from("saas_offers").update({ active: !!active }).eq("id", id);
  return Response.json({ ok: true });
}

// Remove a oferta (desativa o promo na Stripe; cupons não podem ser apagados se já usados).
export async function DELETE(req: Request) {
  if (!(await requireAdmin())) return Response.json({ error: "forbidden" }, { status: 403 });
  const { id } = await req.json().catch(() => ({}));
  if (!id) return Response.json({ error: "id_required" }, { status: 400 });
  const admin = createAdminClient();
  const { data: offer } = await admin.from("saas_offers").select("*").eq("id", id).single();
  if (offer?.coupon_code) {
    try {
      const s = stripe();
      const list = await s.promotionCodes.list({ code: offer.coupon_code, limit: 1 });
      if (list.data[0]) await s.promotionCodes.update(list.data[0].id, { active: false });
    } catch { /* ignora */ }
  }
  await admin.from("saas_offers").delete().eq("id", id);
  return Response.json({ ok: true });
}
