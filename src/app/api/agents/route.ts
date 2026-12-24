import { NextResponse } from "next/server";

import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const OFFICE = process.env.OFFICE_API_BASE || "https://agents.bizanalyticsai.com.br";

async function requireAdmin() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  if ((user.app_metadata as { role?: string } | null)?.role !== "admin")
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  return null;
}

// Proxy para as APIs do Office (OpenClaw) — evita copiar o cliente do gateway.
export async function GET(req: Request) {
  const forbidden = await requireAdmin();
  if (forbidden) return forbidden;
  const view = new URL(req.url).searchParams.get("view") || "agents";
  const path =
    view === "status" ? "/api/openclaw/gateway/status"
    : view === "runtime" ? "/api/openclaw/gateway/agents"
    : "/api/openclaw/agents";
  try {
    const r = await fetch(`${OFFICE}${path}`, { cache: "no-store", signal: AbortSignal.timeout(25000) });
    const data = await r.json();
    return NextResponse.json(data, { status: r.ok ? 200 : r.status });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "office indisponível", agents: [] }, { status: 502 });
  }
}
