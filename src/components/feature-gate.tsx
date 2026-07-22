import Link from "next/link";

import { Lock } from "lucide-react";

import { Button } from "@/components/ui/button";
import { type FeatureKey, FEATURE_MIN_RANK, PLAN_RANK, rankOf } from "@/lib/plan-features";

const RANK_NAME: Record<number, string> = { 1: "Essencial", 2: "Crescimento", 3: "Enterprise" };

function planNameForRank(rank: number) {
  return RANK_NAME[rank] ?? "um plano superior";
}

/**
 * Libera `children` se o plano (slug) atende a feature; caso contrário mostra
 * um estado bloqueado com CTA de upgrade. Server-friendly (sem estado).
 */
export function FeatureGate({
  feature,
  planSlug,
  children,
  title,
  compact = false,
  isAdmin = false,
}: {
  feature: FeatureKey;
  planSlug: string | null | undefined;
  children: React.ReactNode;
  title?: string;
  compact?: boolean;
  isAdmin?: boolean;
}) {
  // Admin tem acesso total — nunca vê estado bloqueado.
  const allowed = isAdmin || rankOf(planSlug) >= FEATURE_MIN_RANK[feature];
  if (allowed) return <>{children}</>;

  const needed = planNameForRank(FEATURE_MIN_RANK[feature]);

  if (compact) {
    return (
      <Button variant="outline" size="sm" asChild className="text-muted-foreground gap-1.5">
        <Link href="/dashboard/billing?upgrade=1">
          <Lock className="size-3.5" /> {title ?? "Recurso"} · {needed}
        </Link>
      </Button>
    );
  }

  return (
    <div className="bg-muted/30 flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed p-6 text-center">
      <div className="bg-background flex size-9 items-center justify-center rounded-lg border">
        <Lock className="text-muted-foreground size-4" />
      </div>
      <div className="space-y-0.5">
        <p className="text-sm font-medium">{title ?? "Recurso bloqueado"}</p>
        <p className="text-muted-foreground text-xs">Disponível no plano {needed} ou superior.</p>
      </div>
      <Button size="sm" asChild>
        <Link href="/dashboard/billing?upgrade=1">Fazer upgrade</Link>
      </Button>
    </div>
  );
}

// Re-export utilitário p/ checagens pontuais em server components.
export { rankOf, PLAN_RANK };
