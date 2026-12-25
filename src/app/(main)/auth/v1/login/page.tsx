"use client";

import { Suspense } from "react";

import { useRouter, useSearchParams } from "next/navigation";

import { SmokeLogin, type SmokeLoginProvider } from "@/components/auth/smoke-login";
import { createClient } from "@/lib/supabase/client";
import { hasValidProof, isAdminEmail } from "@/lib/tfa";

const DESTINO_PADRAO = "/dashboard/default";

/** Só aceita caminhos internos (evita redirecionar para outro site). */
function destinoSeguro(v: string | null) {
  return v && v.startsWith("/") && !v.startsWith("//") ? v : DESTINO_PADRAO;
}

function Login() {
  const router = useRouter();
  const params = useSearchParams();
  const destino = destinoSeguro(params.get("next"));

  async function entrar({ email, password }: { email: string; password: string }) {
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (error) return "E-mail ou senha inválidos.";
    // O administrador confirma o segundo fator antes de abrir o painel.
    if (isAdminEmail(email) && !hasValidProof()) {
      router.push(`/2fa?redirect=${encodeURIComponent(destino)}`);
      return;
    }
    router.replace(destino);
    router.refresh();
  }

  async function provedor(p: SmokeLoginProvider) {
    const supabase = createClient();
    await supabase.auth.signInWithOAuth({
      provider: p,
      options: { redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(destino)}` },
    });
  }

  return (
    <SmokeLogin
      brand="SaaS Manager"
      title="Entrar"
      subtitle="Acesse o painel para acompanhar os seus SaaS."
      tagline="Seus SaaS, num lugar só."
      taglineSub="Receita, clientes e assinaturas sem ruído."
      forgotPasswordHref="mailto:contato@estevamsouza.com.br?subject=Recuperar%20acesso%20ao%20SaaS%20Manager"
      onSubmit={entrar}
      onProviderSignIn={provedor}
      footer={
        <span>
          Ao entrar você concorda com os{" "}
          <a className="underline underline-offset-4" href="/legal/termos">
            termos
          </a>{" "}
          e a{" "}
          <a className="underline underline-offset-4" href="/legal/privacidade">
            política de privacidade
          </a>
          .
        </span>
      }
    />
  );
}

export default function LoginV1() {
  return (
    <Suspense>
      <Login />
    </Suspense>
  );
}
