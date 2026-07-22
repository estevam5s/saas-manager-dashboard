import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

// Health ao vivo do backend de um SaaS (proxy server-side p/ evitar CORS/mixed-content).
// Faz um GET rápido na home/rota de health e mede latência + status.
export async function GET(req: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "não autenticado" }, { status: 401 });

  const url = req.nextUrl.searchParams.get("url");
  if (!url) return NextResponse.json({ error: "url obrigatória" }, { status: 400 });

  async function probe(target: string) {
    const t0 = Date.now();
    try {
      const r = await fetch(target, { method: "GET", signal: AbortSignal.timeout(8000), redirect: "follow", headers: { "User-Agent": "Saastra-Monitor/1.0" } });
      const ms = Date.now() - t0;
      const h: Record<string, string> = {};
      r.headers.forEach((v, k) => (h[k] = v));
      return { ok: r.ok, status: r.status, ms, server: h["server"] || null, cache: h["x-vercel-cache"] || h["cf-cache-status"] || null };
    } catch (e: any) {
      return { ok: false, status: 0, ms: Date.now() - t0, error: e?.name === "TimeoutError" ? "timeout" : "erro de rede" };
    }
  }

  // mede a home + tenta uma rota típica de API/health p/ inferir "backend suportado"
  const base = url.replace(/\/+$/, "");
  const [home, api] = await Promise.all([
    probe(base + "/"),
    probe(base + "/api/health").then((r) => (r.status === 404 ? probe(base + "/api/webhook").then((w) => ({ ...w, note: "webhook" })) : r)),
  ]);

  const backendUp = home.ok || (api.status > 0 && api.status < 500);
  return NextResponse.json({
    at: new Date().toISOString(),
    backend: backendUp ? "suportado" : "indisponível",
    home,
    api,
  });
}
