import { createClient, createAdminClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

// Eventos do calendário persistidos em saas_logs (action='calendar_event', detail=JSON).
async function requireAdmin() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  return (user?.app_metadata as any)?.role === "admin" ? user : null;
}

export async function GET() {
  if (!(await requireAdmin())) return Response.json({ error: "forbidden" }, { status: 403 });
  const admin = createAdminClient();
  const { data } = await admin.from("saas_logs").select("id,detail,created_at").eq("action", "calendar_event").order("created_at", { ascending: false }).limit(500);
  const events = (data ?? [])
    .map((r: any) => { try { return { id: r.id, ...JSON.parse(r.detail) }; } catch { return null; } })
    .filter(Boolean);
  return Response.json({ events });
}

export async function POST(req: Request) {
  if (!(await requireAdmin())) return Response.json({ error: "forbidden" }, { status: 403 });
  const { title, date, color } = await req.json().catch(() => ({}));
  if (!title || !date) return Response.json({ error: "title_date_required" }, { status: 400 });
  const admin = createAdminClient();
  const { data, error } = await admin.from("saas_logs")
    .insert({ action: "calendar_event", detail: JSON.stringify({ title, date, color: color || "primary" }), level: "info", actor: "admin" })
    .select("id").single();
  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ ok: true, id: data.id });
}

export async function DELETE(req: Request) {
  if (!(await requireAdmin())) return Response.json({ error: "forbidden" }, { status: 403 });
  const { id } = await req.json().catch(() => ({}));
  if (!id) return Response.json({ error: "id_required" }, { status: 400 });
  const admin = createAdminClient();
  await admin.from("saas_logs").delete().eq("id", id).eq("action", "calendar_event");
  return Response.json({ ok: true });
}
