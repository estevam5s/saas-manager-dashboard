import { redirect } from "next/navigation";

import { Topo } from "@/components/bento";
import { getCurrentPlan } from "@/lib/plan";
import { createClient } from "@/lib/supabase/server";

import { ProfileForm } from "./_components/profile-form";
import { SecurityCard } from "./_components/security-card";

export const metadata = { title: "Conta" };

export default async function Page() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/auth/v1/login");

  const [{ data: profile }, plan] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", user.id).maybeSingle(),
    getCurrentPlan(),
  ]);

  return (
    <div className="@container/main flex flex-col gap-3">
      <Topo titulo="Conta" texto="Seus dados e a segurança do acesso." />
      <div className="grid items-start gap-3 lg:grid-cols-2">
        <ProfileForm profile={profile ?? { id: user.id, email: user.email }} />
        <SecurityCard planSlug={plan.slug} isAdmin={plan.isAdmin} />
      </div>
    </div>
  );
}
