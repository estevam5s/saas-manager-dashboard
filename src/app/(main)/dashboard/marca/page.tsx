"use client";

import { useEffect, useState } from "react";

import { Loader2 } from "lucide-react";
import { toast } from "sonner";

import { Bloco, Topo, Vazio } from "@/components/bento";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const LOGOS = [
  { key: "logo_site_px", label: "Logo do site", hint: "Cabeçalho / navbar" },
  { key: "logo_login_px", label: "Logo de login/registro", hint: "Telas de acesso" },
  { key: "logo_dashboard_px", label: "Logo do dashboard", hint: "Painel do usuário" },
  { key: "logo_admin_px", label: "Logo do admin", hint: "Painel administrativo" },
  { key: "logo_stripe_px", label: "Logo dos produtos Stripe", hint: "Checkout / faturas" },
  { key: "favicon_px", label: "Favicon", hint: "Ícone ao lado da URL" },
];
const INFO = [
  { key: "company_name", label: "Nome da empresa", ph: "Saastra Tecnologia" },
  { key: "company_email", label: "E-mail de contato", ph: "contato@empresa.com" },
  { key: "company_phone", label: "Telefone", ph: "(00) 00000-0000" },
  { key: "company_address", label: "Endereço", ph: "Rua, nº, cidade/UF" },
  { key: "company_cnpj", label: "CNPJ", ph: "00.000.000/0001-00" },
];

export default function MarcaPage() {
  const [form, setForm] = useState<Record<string, any>>({});
  const [state, setState] = useState<"loading" | "ok" | "denied">("loading");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    (async () => {
      const res = await fetch("/api/admin/brand", { cache: "no-store" });
      if (!res.ok) {
        setState("denied");
        return;
      }
      const json = await res.json();
      setForm(json.settings || {});
      setState("ok");
    })();
  }, []);

  const save = async () => {
    setSaving(true);
    const res = await fetch("/api/admin/brand", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    }).catch(() => null);
    setSaving(false);
    if (res?.ok) toast.success("Marca atualizada.");
    else toast.error("Não consegui salvar.");
  };
  const set = (k: string, v: any) => setForm((f) => ({ ...f, [k]: v }));

  return (
    <div className="flex flex-col gap-3">
      <Topo titulo="Marca" texto="Tamanho do logo em cada lugar e os dados da empresa que aparecem no site.">
        {state === "ok" && (
          <Button onClick={save} disabled={saving}>
            {saving && <Loader2 className="size-4 animate-spin" />} Salvar alterações
          </Button>
        )}
      </Topo>
      {state !== "ok" ? (
        <Bloco>
          <Vazio>{state === "loading" ? "Lendo as configurações." : "Só o administrador abre esta tela."}</Vazio>
        </Bloco>
      ) : (
        <div className="grid items-start gap-3 lg:grid-cols-2">
          <Bloco titulo="Tamanho dos logos" nota="Em pixels, de 8 a 512">
            <ul className="divide-y">
              {LOGOS.map((l) => (
                <li key={l.key} className="flex items-center gap-4 py-3">
                  <span className="grid size-14 shrink-0 place-items-center overflow-hidden rounded-2xl bg-muted">
                    {/* biome-ignore lint/performance/noImgElement: prévia no tamanho digitado */}
                    <img
                      src="/logo.png"
                      alt=""
                      style={{ width: Math.min(56, Number(form[l.key]) || 24), height: "auto" }}
                    />
                  </span>
                  <Label htmlFor={l.key} className="block min-w-0 flex-1">
                    <span className="block text-sm">{l.label}</span>
                    <span className="mt-0.5 block font-normal text-[13px] text-muted-foreground">{l.hint}</span>
                  </Label>
                  <Input
                    id={l.key}
                    type="number"
                    min={8}
                    max={512}
                    value={form[l.key] ?? ""}
                    onChange={(e) => set(l.key, e.target.value)}
                    className="w-24 text-right font-mono"
                  />
                </li>
              ))}
            </ul>
          </Bloco>
          <Bloco titulo="Dados da empresa">
            <div className="flex flex-col gap-4">
              {INFO.map((i) => (
                <div key={i.key} className="flex flex-col gap-1.5">
                  <Label htmlFor={i.key}>{i.label}</Label>
                  <Input
                    id={i.key}
                    placeholder={i.ph}
                    value={form[i.key] ?? ""}
                    onChange={(e) => set(i.key, e.target.value)}
                  />
                </div>
              ))}
            </div>
          </Bloco>
        </div>
      )}
    </div>
  );
}
