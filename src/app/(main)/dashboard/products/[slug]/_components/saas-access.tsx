"use client";

import { useState } from "react";

import { Loader2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

// Form para salvar credenciais/acessos do SaaS (token de gerenciamento Supabase + conta Stripe)
export function SaasAccessForm({ productId, tem }: { productId: string; tem: { supabase: boolean; stripe: boolean } }) {
  const [mgmt, setMgmt] = useState("");
  const [stripeKey, setStripeKey] = useState("");
  const [saving, setSaving] = useState(false);

  // O valor guardado nunca volta para o navegador: campo vazio mantém o que está no cofre.
  async function guardar(chave: string, valor: string) {
    if (!valor.trim()) return;
    const r = await fetch("/api/vault/chave", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ produto: productId, chave, valor }),
    });
    if (!r.ok) throw new Error((await r.json().catch(() => null))?.error ?? "O servidor não respondeu.");
  }

  async function save() {
    setSaving(true);
    try {
      await guardar("SUPABASE_MGMT_TOKEN", mgmt);
      await guardar("STRIPE_SECRET_KEY", stripeKey);
      setMgmt("");
      setStripeKey("");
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
        <Input
          type="password"
          value={mgmt}
          onChange={(e) => setMgmt(e.target.value)}
          placeholder={tem.supabase ? "Guardado. Cole outro para trocar." : "sbp_…"}
        />
        <p className="text-muted-foreground text-xs">Usado só no servidor para ler o storage deste SaaS.</p>
      </div>
      <div className="flex flex-col gap-1.5">
        <Label className="text-xs">Chave secreta Stripe (sk_live_… ou rk_live_…)</Label>
        <Input
          type="password"
          value={stripeKey}
          onChange={(e) => setStripeKey(e.target.value)}
          placeholder={tem.stripe ? "Guardada. Cole outra para trocar." : "sk_live_… / rk_live_…"}
        />
        <p className="text-muted-foreground text-xs">
          Usada só no servidor para calcular o MRR real (assinaturas ativas).
        </p>
      </div>
      <div>
        <Button onClick={save} disabled={saving || (!mgmt.trim() && !stripeKey.trim())} size="sm">
          {saving && <Loader2 className="size-4 animate-spin" />}
          Salvar acessos
        </Button>
      </div>
    </div>
  );
}
