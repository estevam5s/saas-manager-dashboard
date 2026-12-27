import { type NextRequest, NextResponse } from "next/server";

import { baixarCopia } from "@/lib/copias";
import { ehAdmin } from "@/lib/papel";
import { createAdminClient, createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const maxDuration = 300;

// Repassa o .tar.gz da VPS. A senha do serviço fica só aqui. É código-fonte: só administrador.
export async function GET(req: NextRequest) {
  const {
    data: { user },
  } = await (await createClient()).auth.getUser();
  if (!user) return NextResponse.json({ error: "não autenticado" }, { status: 401 });
  if (!ehAdmin(user)) return NextResponse.json({ error: "acesso restrito" }, { status: 403 });

  const id = req.nextUrl.searchParams.get("id") ?? "";
  if (!/^[a-z0-9._-]{1,100}\/[a-z0-9._-]{1,100}$/.test(id))
    return NextResponse.json({ error: "id inválido" }, { status: 400 });

  const r = await baixarCopia(id).catch(() => null);
  if (!r?.ok || !r.body) {
    const cheio = r?.status === 429;
    return NextResponse.json(
      { error: cheio ? "Já há dois downloads em andamento. Tente em um minuto." : "A VPS não entregou o arquivo." },
      { status: cheio ? 429 : 502 },
    );
  }
  await createAdminClient()
    .from("saas_logs")
    .insert({ action: "backup.download", detail: `${user.email ?? user.id} baixou o código de ${id}` });
  return new NextResponse(r.body, {
    headers: {
      "Content-Type": "application/gzip",
      "Content-Disposition": `attachment; filename="${id.split("/")[1]}.tar.gz"`,
      "Cache-Control": "no-store",
    },
  });
}
