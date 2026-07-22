"use client";

import { useState } from "react";

import { ShieldAlert, Loader2, RefreshCw } from "lucide-react";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";

// Dispara a auditoria de segurança AO VIVO do SaaS e recarrega a página com o resultado.
export function SecurityAuditButton({ slug, audited }: { slug: string; audited?: boolean }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const router = useRouter();

  async function run() {
    setBusy(true);
    setErr(null);
    try {
      const r = await fetch("/api/products/security-audit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug }),
      });
      const d = await r.json();
      if (!r.ok) {
        setErr(d.error || "Falha na auditoria");
        return;
      }
      router.refresh();
    } catch (e: any) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex items-center gap-2">
      {err && <span className="text-xs text-red-500">{err}</span>}
      <Button size="sm" variant={audited ? "outline" : "default"} onClick={run} disabled={busy}>
        {busy ? (
          <Loader2 className="mr-1 size-4 animate-spin" />
        ) : audited ? (
          <RefreshCw className="mr-1 size-4" />
        ) : (
          <ShieldAlert className="mr-1 size-4" />
        )}
        {busy ? "Auditando…" : audited ? "Reauditar" : "Auditar segurança"}
      </Button>
    </div>
  );
}
