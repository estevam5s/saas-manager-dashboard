"use client";

import { useState } from "react";

import { Check, Loader2, Star } from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { pedirAceite } from "@/lib/aceite";

type Plan = Record<string, any>;

const brl = (v: number) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(v || 0);

type Subscription = Record<string, any> | null;

export function PlansCheckout({
  plans,
  subscription,
  currentPlanName,
}: {
  plans: Plan[];
  subscription?: Subscription;
  currentPlanName?: string;
}) {
  const [cycle, setCycle] = useState<"monthly" | "yearly">("monthly");
  const [loading, setLoading] = useState<string | null>(null);
  const [portalLoading, setPortalLoading] = useState(false);

  const currentSlug = subscription?.plan_slug;
  const hasPaid = Boolean(subscription?.stripe_customer_id) && subscription?.plan_slug !== "gratuito";

  const statusLabel: Record<string, string> = {
    active: "Ativo",
    trialing: "Em teste",
    past_due: "Pagamento pendente",
    canceled: "Cancelado",
  };
  const fmtDate = (d?: string) => (d ? new Date(d).toLocaleDateString("pt-BR") : "—");

  async function openPortal() {
    setPortalLoading(true);
    try {
      const res = await fetch("/api/portal", { method: "POST" });
      const data = await res.json();
      if (data.url) window.location.href = data.url;
      else toast.error("Não foi possível abrir o portal", { description: data.error ?? "Tente novamente." });
    } catch {
      toast.error("Erro ao abrir o portal de assinatura.");
    } finally {
      setPortalLoading(false);
    }
  }

  async function checkout(slug: string) {
    if (!(await pedirAceite(cycle === "yearly" ? "anual" : "mensal"))) return;
    setLoading(slug);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan_slug: slug, cycle, aceite: true }),
      });
      const data = await res.json();
      if (data.url) {
        window.location.href = data.url;
      } else {
        toast.error("Não foi possível iniciar o checkout", { description: data.error ?? "Tente novamente." });
      }
    } catch {
      toast.error("Erro ao conectar com o checkout.");
    } finally {
      setLoading(null);
    }
  }

  const priceFor = (p: Plan) => (cycle === "yearly" ? Number(p.yearly_price) : Number(p.monthly_price));
  const saving = (p: Plan) => Math.max(0, Number(p.monthly_price) * 12 - Number(p.yearly_price));

  return (
    <div className="flex flex-col gap-6">
      {subscription && (
        <Card>
          <CardHeader>
            <CardDescription>Minha assinatura</CardDescription>
            <CardTitle className="flex items-center gap-2">
              {currentPlanName ?? subscription.plan_slug}
              <Badge variant={subscription.cancel_at_period_end ? "outline" : "default"}>
                {subscription.cancel_at_period_end
                  ? "Cancelando"
                  : (statusLabel[subscription.status] ?? subscription.status)}
              </Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-muted-foreground text-sm">
              {subscription.status === "trialing" && subscription.trial_end
                ? `Teste grátis até ${fmtDate(subscription.trial_end)}`
                : subscription.current_period_end
                  ? `${subscription.cancel_at_period_end ? "Acesso até" : "Renova em"} ${fmtDate(subscription.current_period_end)}`
                  : "Plano gratuito"}
            </p>
            {hasPaid && (
              <Button variant="outline" onClick={openPortal} disabled={portalLoading}>
                {portalLoading && <Loader2 className="size-4 animate-spin" />}
                Gerenciar assinatura
              </Button>
            )}
          </CardContent>
        </Card>
      )}

      <div className="space-y-1 text-center">
        <h1 className="text-3xl tracking-tight">Escolha seu plano</h1>
        <p className="text-muted-foreground text-sm">7 dias grátis · cancele quando quiser</p>
      </div>

      <div className="flex justify-center">
        <div className="inline-flex rounded-full bg-muted p-1">
          <button
            type="button"
            onClick={() => setCycle("monthly")}
            className={`rounded-full px-4 py-1.5 font-medium text-sm ${cycle === "monthly" ? "bg-background shadow" : "text-muted-foreground"}`}
          >
            Mensal
          </button>
          <button
            type="button"
            onClick={() => setCycle("yearly")}
            className={`rounded-full px-4 py-1.5 font-medium text-sm ${cycle === "yearly" ? "bg-background shadow" : "text-muted-foreground"}`}
          >
            Anual <span className="text-primary">−20%</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        {plans.map((p) => {
          const isCurrent = p.slug === currentSlug;
          const isFree = p.billing_type === "free";
          return (
            <Card key={p.slug} className={p.highlight ? "border-primary shadow-lg" : ""}>
              <CardHeader>
                {p.highlight && (
                  <Badge className="mb-2 w-fit">
                    <Star className="size-3" /> Popular
                  </Badge>
                )}
                <CardTitle>{p.name}</CardTitle>
                <CardDescription>{p.description}</CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col gap-4">
                <div>
                  <span className="font-semibold text-3xl tabular-nums">{isFree ? "Grátis" : brl(priceFor(p))}</span>
                  {!isFree && (
                    <span className="text-muted-foreground text-sm">{cycle === "yearly" ? "/ano" : "/mês"}</span>
                  )}
                  {cycle === "yearly" && !isFree && saving(p) > 0 && (
                    <p className="mt-1 font-medium text-primary text-xs">Economize {brl(saving(p))}/ano</p>
                  )}
                </div>

                <Button
                  className="w-full"
                  variant={p.highlight ? "default" : "outline"}
                  disabled={isCurrent || isFree || loading === p.slug}
                  onClick={() => checkout(p.slug)}
                >
                  {loading === p.slug && <Loader2 className="size-4 animate-spin" />}
                  {isCurrent ? "Plano atual" : isFree ? "Plano gratuito" : `Assinar ${p.name}`}
                </Button>

                <ul className="flex flex-col gap-2">
                  {(p.features ?? []).map((f: string) => (
                    <li key={f} className="flex items-start gap-2 text-sm">
                      <Check className="mt-0.5 size-4 shrink-0 text-primary" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
