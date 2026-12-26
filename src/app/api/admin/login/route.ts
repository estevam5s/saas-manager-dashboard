import { createClient as createSb } from "@supabase/supabase-js";

import { ehAdmin } from "@/lib/papel";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { conferirCodigo, criarProva, pedirCodigo } from "@/lib/segundo-fator";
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

// POST { email, password } → confere a senha e o papel de admin e manda o código no Telegram ({ precisa_codigo, desafio }).
// POST { email, password, desafio, codigo } → devolve o token de sessão e a prova do segundo fator.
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

  if (!ehAdmin(data.user)) {
    return Response.json({ error: "acesso restrito a administradores" }, { status: 403, headers: cors });
  }

  if (!body.codigo) {
    const r = await pedirCodigo(email);
    if (!r.desafio) return Response.json({ error: r.erro }, { status: 502, headers: cors });
    return Response.json({ precisa_codigo: true, desafio: r.desafio }, { headers: cors });
  }
  if (!(await conferirCodigo(email, String(body.desafio || ""), String(body.codigo))))
    return Response.json({ error: "código inválido ou vencido" }, { status: 401, headers: cors });

  const { data: prof } = await createAdminClient().from("profiles").select("name").eq("id", data.user.id).maybeSingle();
  return Response.json(
    {
      prova: await criarProva(data.user.id),
      token: data.session.access_token,
      refresh_token: data.session.refresh_token,
      expires_at: data.session.expires_at,
      user: { id: data.user.id, email: data.user.email, name: prof?.name || data.user.email },
    },
    { headers: cors },
  );
}
