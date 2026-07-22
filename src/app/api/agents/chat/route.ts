import { NextResponse } from "next/server";

import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const OFFICE = process.env.OFFICE_API_BASE || "https://agents.bizanalyticsai.com.br";

// Conversa com um agente (via Office/OpenClaw). Body: { agentId?, agentName?, message }
export async function POST(req: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  if ((user.app_metadata as { role?: string } | null)?.role !== "admin")
    return NextResponse.json({ error: "forbidden" }, { status: 403 });

  const body = await req.json().catch(() => ({}));
  if (!body?.message?.trim()) return NextResponse.json({ error: "message obrigatório" }, { status: 400 });
  try {
    const r = await fetch(`${OFFICE}/api/openclaw/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ agentId: body.agentId, agentName: body.agentName, message: body.message }),
      signal: AbortSignal.timeout(55000),
    });
    const data = await r.json();
    return NextResponse.json(data, { status: r.ok ? 200 : r.status });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "timeout do agente" }, { status: 502 });
  }
}
