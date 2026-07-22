"use client";

import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import AuthExperience from "@/components/auth-experience";

export const dynamic = "force-dynamic";

const HERO = "https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=1400&q=80"; // dashboard/analytics

export default function RegisterV1() {
  const router = useRouter();
  const supabase = createClient();

  async function onRegister({ name, email, password }: { name: string; email: string; password: string }) {
    const { error } = await supabase.auth.signUp({ email, password, options: { data: { full_name: name } } });
    if (error) return error.message;
    router.push("/dashboard/billing"); router.refresh();
  }
  async function onGoogle() {
    await supabase.auth.signInWithOAuth({ provider: "google", options: { redirectTo: `${window.location.origin}/auth/callback?next=/dashboard/default` } });
  }
  async function onGithub() {
    await supabase.auth.signInWithOAuth({ provider: "github", options: { redirectTo: `${window.location.origin}/auth/callback?next=/dashboard/default` } });
  }

  return (
    <AuthExperience
      mode="register"
      appName="SaaS Manager"
      logoSrc="/brand-logo.png"
      siteUrl="/"
      loginUrl="/auth/v1/login"
      registerUrl="/auth/v1/register"
      heroImageSrc={HERO}
      heroTagline="Gerencie clientes, planos e assinaturas do seu SaaS."
      accent="#7c3aed"
      onRegister={onRegister}
      onGoogle={onGoogle}
      onGithub={onGithub}
    />
  );
}
