import { createClient as createSb } from "@supabase/supabase-js";

import { ehAdmin } from "@/lib/papel";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { createAdminClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

export function OPTIONS() {
  return new Response(null, { status: 204, headers: cors });
}

// POST { email, password } → valida no Supabase, exige papel admin, devolve token de sessão.
// Usado pela CLI `saas` para autenticar com login e senha.
export async function POST(req: Request) {
  if (!(await rateLimit(`cli-login:${clientIp(req)}`, 8, 900_000)).ok)
    return Response.json({ error: "muitas tentativas, espere 15 minutos" }, { status: 429, headers: cors });
  let body: any = {};
  try {
    body = await req.json();
  } catch {
    /* noop */
  }
  const email = String(body.email || "").trim();
  const password = String(body.password || "");
  if (!email || !password) {
    return Response.json({ error: "email e senha obrigatórios" }, { status: 400, headers: cors });
  }

  const sb = createSb(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { data, error } = await sb.auth.signInWithPassword({ email, password });
  if (error || !data.session || !data.user) {
    return Response.json({ error: "credenciais inválidas" }, { status: 401, headers: cors });
  }

  const admin = createAdminClient();
  const { data: prof } = await admin.from("profiles").select("role, name").eq("id", data.user.id).maybeSingle();
  if (!ehAdmin(data.user)) {
    return Response.json({ error: "acesso restrito a administradores" }, { status: 403, headers: cors });
  }

  return Response.json(
    {
      token: data.session.access_token,
      refresh_token: data.session.refresh_token,
      expires_at: data.session.expires_at,
      user: { id: data.user.id, email: data.user.email, name: prof?.name || data.user.email },
    },
    { headers: cors },
  );
}
