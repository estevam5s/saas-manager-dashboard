import Stripe from "stripe";

import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

const TRIAL_DAYS = Number(process.env.TRIAL_DAYS || 7);

export async function POST(req: Request) {
  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, { apiVersion: "2024-06-20" as any });
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return Response.json({ error: "unauthorized" }, { status: 401 });

  const { plan_slug, cycle = "monthly" } = await req.json().catch(() => ({}));
  if (!plan_slug) return Response.json({ error: "plan_slug_required" }, { status: 400 });

  const { data: plan } = await supabase.from("plans").select("*").eq("slug", plan_slug).single();
  if (!plan || plan.billing_type === "free") return Response.json({ error: "invalid_plan" }, { status: 400 });

  const priceId = cycle === "yearly" ? plan.stripe_price_yearly : plan.stripe_price_monthly;
  if (!priceId) return Response.json({ error: "price_not_configured" }, { status: 400 });

  // reaproveita customer
  const { data: sub } = await supabase.from("subscriptions").select("stripe_customer_id").eq("user_id", user.id).maybeSingle();
  let customerId = sub?.stripe_customer_id as string | undefined;
  if (!customerId) {
    const customer = await stripe.customers.create({ email: user.email, metadata: { user_id: user.id, app: "saas-manager" } });
    customerId = customer.id;
    await supabase.from("subscriptions").update({ stripe_customer_id: customerId }).eq("user_id", user.id);
  }

  const base = process.env.VITE_SITE_URL || new URL(req.url).origin;
  const meta = { user_id: user.id, plan_slug, cycle, app: "saas-manager" };

  const session = await stripe.checkout.sessions.create({
    mode: "subscription",
    customer: customerId,
    line_items: [{ price: priceId, quantity: 1 }],
    allow_promotion_codes: true,
    locale: "pt-BR",
    metadata: meta,
    subscription_data: { trial_period_days: TRIAL_DAYS, metadata: meta },
    success_url: `${base}/dashboard/default?status=success`,
    cancel_url: `${base}/dashboard/billing?status=cancelled`,
  });

  return Response.json({ url: session.url });
}
