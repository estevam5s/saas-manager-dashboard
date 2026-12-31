import { createClient } from "@/lib/supabase/server";

import { UsersManager } from "./_components/users-manager";

export const metadata = { title: "Usuários" };
export const dynamic = "force-dynamic";

export default async function Page() {
  const supabase = await createClient();
  const [{ data: profiles }, { data: subs }, { data: plans }, { data: auth }] = await Promise.all([
    supabase
      .from("profiles")
      .select("id,name,email,role,permissions")
      .order("role", { ascending: true })
      .order("created_at", { ascending: false }),
    supabase.from("subscriptions").select("user_id,plan_slug,status"),
    supabase.from("plans").select("slug,name").order("sort_order", { ascending: true }),
    supabase.auth.getUser(),
  ]);

  const subByUser = new Map((subs ?? []).map((s) => [s.user_id, s]));
  const people = (profiles ?? []).map((p) => ({
    ...p,
    plan: subByUser.get(p.id)?.plan_slug ?? "gratuito",
    status: subByUser.get(p.id)?.status,
  }));

  const planList = (plans ?? []).length ? (plans as any) : [{ slug: "gratuito", name: "Gratuito" }];
  return <UsersManager initial={people} plans={planList} currentUserId={auth.user?.id} />;
}
