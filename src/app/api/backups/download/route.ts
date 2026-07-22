import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

// Proxy de download do backup (mantém o token da VPS só no servidor). Só admin logado.
export async function GET(req: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "não autenticado" }, { status: 401 });

  const id = req.nextUrl.searchParams.get("id");
  if (!id) return NextResponse.json({ error: "id obrigatório" }, { status: 400 });

  const base = process.env.BACKUP_API_URL;
  const token = process.env.BACKUP_API_TOKEN;
  if (!base || !token) return NextResponse.json({ error: "backup API não configurada" }, { status: 500 });

  const upstream = await fetch(`${base}/api/download?id=${encodeURIComponent(id)}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!upstream.ok || !upstream.body) return NextResponse.json({ error: "falha no download" }, { status: 502 });

  const fname = `${id.split("__").pop()}.tar.gz`;
  return new NextResponse(upstream.body, {
    headers: {
      "Content-Type": "application/gzip",
      "Content-Disposition": `attachment; filename="${fname}"`,
    },
  });
}
