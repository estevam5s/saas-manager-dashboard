import Stripe from "stripe";

import { createAdminClient } from "@/lib/supabase/server";
import { notifyCancellation, notifyDunning } from "@/lib/notify-email";

async function emailForCustomer(admin: any, customerId?: string | null): Promise<string | null> {
  try {
    if (!customerId) return null;
    const { data: sub } = await admin.from("subscriptions").select("user_id").eq("stripe_customer_id", customerId).maybeSingle();
    if (!sub?.user_id) return null;
    const { data } = await admin.auth.admin.getUserById(sub.user_id);
    return data?.user?.email || null;
  } catch { return null; }
}

export const runtime = "nodejs";

async function planFromPrice(admin: any, priceId?: string) {
  if (!priceId) return null;
  const { data } = await admin
    .from("plans")
    .select("slug,billing_type")
    .or(`stripe_price_monthly.eq.${priceId},stripe_price_yearly.eq.${priceId}`)
    .limit(1)
    .single();
  return data || null;
}

async function syncSubscription(admin: any, s: Stripe.Subscription) {
  const priceId = s.items?.data?.[0]?.price?.id;
  const plan = await planFromPrice(admin, priceId);
  const userId = (s.metadata as any)?.user_id;
  const patch: Record<string, any> = {
    status: s.status,
    billing_cycle: s.items?.data?.[0]?.price?.recurring?.interval === "year" ? "yearly" : "monthly",
    stripe_subscription_id: s.id,
    stripe_customer_id: s.customer as string,
    current_period_end: (s as any).current_period_end ? new Date((s as any).current_period_end * 1000).toISOString() : null,
    trial_end: s.trial_end ? new Date(s.trial_end * 1000).toISOString() : null,
    cancel_at_period_end: !!s.cancel_at_period_end,
  };
  if (plan) patch.plan_slug = plan.slug;
  if (userId) await admin.from("subscriptions").update(patch).eq("user_id", userId);
  else await admin.from("subscriptions").update(patch).eq("stripe_customer_id", s.customer as string);
}

export async function POST(req: Request) {
  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, { apiVersion: "2024-06-20" as any });
  const sig = req.headers.get("stripe-signature");
  const body = await req.text();
  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(body, sig!, process.env.STRIPE_WEBHOOK_SECRET!);
  } catch (err: any) {
    return new Response(`Webhook signature error: ${err.message}`, { status: 400 });
  }

  const admin = createAdminClient();

  // idempotência
  const { error: dup } = await admin
    .from("payment_events")
    .insert({ stripe_event_id: event.id, type: event.type, payload: event.data.object });
  if (dup && (dup as any).code === "23505") return Response.json({ received: true, duplicate: true });

  try {
    switch (event.type) {
      case "customer.subscription.created":
      case "customer.subscription.updated":
        await syncSubscription(admin, event.data.object as Stripe.Subscription);
        break;
      case "customer.subscription.deleted": {
        const s = event.data.object as Stripe.Subscription;
        await admin
          .from("subscriptions")
          .update({ plan_slug: "gratuito", status: "canceled", billing_cycle: "free", stripe_subscription_id: null, cancel_at_period_end: false })
          .eq("stripe_customer_id", s.customer as string);
        emailForCustomer(admin, s.customer as string).then((to) => { if (to) void notifyCancellation(to); }).catch(() => {});
        break;
      }
      case "invoice.payment_failed": {
        const inv = event.data.object as Stripe.Invoice;
        if (inv.customer) await admin.from("subscriptions").update({ status: "past_due" }).eq("stripe_customer_id", inv.customer as string);
        emailForCustomer(admin, (inv.customer as string) || null).then((to) => { if (to) void notifyDunning(to); }).catch(() => {});
        break;
      }
    }
  } catch (e: any) {
    return Response.json({ error: e.message }, { status: 500 });
  }
  return Response.json({ received: true });
}
