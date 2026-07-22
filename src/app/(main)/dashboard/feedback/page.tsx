import { redirect } from "next/navigation";
import { createClient, createAdminClient } from "@/lib/supabase/server";
export const dynamic = "force-dynamic";
export const metadata = { title: "Feedbacks" };
type F = { id:number; name:string|null; email:string|null; type:string; message:string; page:string|null; created_at:string };
const TL:Record<string,string>={sugestao:"Sugestão",elogio:"Elogio",critica:"Crítica",bug:"Problema",outro:"Outro"};
export default async function FeedbackAdminPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user || (user.app_metadata as any)?.role !== "admin") redirect("/dashboard/billing");
  const { data } = await createAdminClient().from("feedback").select("*").order("created_at",{ascending:false}).limit(300);
  const items = (data ?? []) as F[];
  return (<div className="p-6"><h1 className="text-2xl font-bold">Feedbacks dos usuários</h1><p className="mt-1 text-sm text-muted-foreground">{items.length} mensagem(ns).</p>{items.length===0?(<div className="mt-6 rounded-2xl border border-dashed py-16 text-center text-muted-foreground">Nenhum feedback ainda.</div>):(<div className="mt-6 space-y-3">{items.map(f=>(<div key={f.id} className="rounded-xl border bg-card p-4"><div className="flex flex-wrap items-center gap-2"><span className="rounded-full bg-violet-500/15 px-2.5 py-0.5 text-[11px] font-medium text-violet-500">{TL[f.type]??f.type}</span><span className="text-sm font-medium">{f.name||"Anônimo"}</span>{f.email&&<span className="text-xs text-muted-foreground">· {f.email}</span>}<span className="ml-auto text-xs text-muted-foreground">{new Date(f.created_at).toLocaleString("pt-BR")}</span></div><p className="mt-2 whitespace-pre-wrap text-sm">{f.message}</p></div>))}</div>)}</div>);
}
