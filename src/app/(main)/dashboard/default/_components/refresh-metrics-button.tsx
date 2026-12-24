"use client";

import * as React from "react";

import { useRouter } from "next/navigation";

import { RefreshCw } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";

// Botão "Atualizar métricas": invalida o cache e recarrega os dados ao vivo da Stripe.
export function RefreshMetricsButton() {
  const router = useRouter();
  const [loading, setLoading] = React.useState(false);

  async function refresh() {
    setLoading(true);
    try {
      const res = await fetch("/api/refresh-metrics-cache", { method: "POST" });
      if (!res.ok) throw new Error();
      toast.success("Métricas atualizadas", { description: "Recalculado ao vivo da Stripe." });
      router.refresh();
    } catch {
      toast.error("Não foi possível atualizar agora");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Button variant="outline" size="sm" onClick={refresh} disabled={loading} className="gap-1.5">
      <RefreshCw className={`size-3.5 ${loading ? "animate-spin" : ""}`} />
      Atualizar métricas
    </Button>
  );
}
