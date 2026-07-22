"use client";

import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import AuthExperience from "@/components/auth-experience";

export const dynamic = "force-dynamic";

const HERO = "https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=1400&q=80"; // dashboard/analytics

export default function LoginV1() {
  const router = useRouter();
  const supabase = createClient();

  async function onLogin(email: string, password: string) {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) return "E-mail ou senha inválidos.";
    router.push("/dashboard/default"); router.refresh();
  }
  async function onGoogle() {
    await supabase.auth.signInWithOAuth({ provider: "google", options: { redirectTo: `${window.location.origin}/auth/callback?next=/dashboard/default` } });
  }
  async function onGithub() {
    await supabase.auth.signInWithOAuth({ provider: "github", options: { redirectTo: `${window.location.origin}/auth/callback?next=/dashboard/default` } });
  }

  return (
    <AuthExperience
      mode="login"
      appName="SaaS Manager"
      logoSrc="/brand-logo.png"
      siteUrl="/"
      loginUrl="/auth/v1/login"
      registerUrl="/auth/v1/register"
      heroImageSrc={HERO}
      heroTagline="Gerencie clientes, planos e assinaturas do seu SaaS."
      accent="#7c3aed"
      onLogin={onLogin}
      onGoogle={onGoogle}
      onGithub={onGithub}
    />
  );
}
