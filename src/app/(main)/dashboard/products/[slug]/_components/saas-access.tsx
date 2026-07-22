"use client";

import { useState } from "react";

import { Loader2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createClient } from "@/lib/supabase/client";

// Form para salvar credenciais/acessos do SaaS (token de gerenciamento Supabase + conta Stripe)
export function SaasAccessForm({ productId, env }: { productId: string; env: Record<string, string> }) {
  const supabase = createClient();
  const [mgmt, setMgmt] = useState(env.SUPABASE_MGMT_TOKEN ?? "");
  const [stripeKey, setStripeKey] = useState(env.STRIPE_SECRET_KEY ?? "");
  const [saving, setSaving] = useState(false);

  async function upsert(key: string, value: string, category: string, secret: boolean) {
    // remove anterior e insere (sem unique constraint, simplifica)
    await supabase.from("saas_env_vars").delete().eq("product_id", productId).eq("key", key);
    if (value.trim()) {
      await supabase.from("saas_env_vars").insert({ product_id: productId, key, value: value.trim(), category, is_secret: secret });
    }
  }

  async function save() {
    setSaving(true);
    try {
      await upsert("SUPABASE_MGMT_TOKEN", mgmt, "supabase", true);
      await upsert("STRIPE_SECRET_KEY", stripeKey, "stripe", true);
      toast.success("Acessos salvos. Use 'Atualizar métricas' para puxar storage e MRR.");
    } catch (e: any) {
      toast.error("Erro ao salvar", { description: e.message });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-1.5">
        <Label className="text-xs">Token de gerenciamento do Supabase (sbp_…)</Label>
        <Input type="password" value={mgmt} onChange={(e) => setMgmt(e.target.value)} placeholder="sbp_…" />
        <p className="text-muted-foreground text-xs">Usado só no servidor para ler o storage deste SaaS.</p>
      </div>
      <div className="flex flex-col gap-1.5">
        <Label className="text-xs">Chave secreta Stripe (sk_live_… ou rk_live_…)</Label>
        <Input type="password" value={stripeKey} onChange={(e) => setStripeKey(e.target.value)} placeholder="sk_live_… / rk_live_…" />
        <p className="text-muted-foreground text-xs">Usada só no servidor para calcular o MRR real (assinaturas ativas).</p>
      </div>
      <div>
        <Button onClick={save} disabled={saving} size="sm">
          {saving && <Loader2 className="size-4 animate-spin" />}
          Salvar acessos
        </Button>
      </div>
    </div>
  );
}
