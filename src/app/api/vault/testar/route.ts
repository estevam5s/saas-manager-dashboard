import { NextResponse } from "next/server";

import { abrir } from "@/lib/cifra-cofre";
import { veioCifrado } from "@/lib/cofre";
import { soAdmin } from "@/lib/so-admin";
import { createAdminClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

type Teste = { chave: string; estado: "ok" | "recusada" | "sem_resposta"; nota: string };
const UUID = /^[0-9a-f]{8}-[0-9a-f-]{27}$/i;

// Pergunta a cada serviço se a chave ainda vale. Só consultas, nada é criado nem alterado.
export async function POST(req: Request) {
  const p = await soAdmin(req, "cofre-testar", 60);
  if ("erro" in p) return p.erro;
  const { produto } = (await req.json().catch(() => ({}))) as { produto?: unknown };
  if (typeof produto !== "string" || !UUID.test(produto))
    return NextResponse.json({ error: "produto inválido" }, { status: 400 });

  const { data } = await createAdminClient().from("saas_env_vars").select("key,value").eq("product_id", produto);
  const env = Object.fromEntries(
    abrir<{ key: string; value: string | null }>(data).map((r) => [r.key, String(r.value ?? "").trim()]),
  );
  const testes: Promise<Teste>[] = [];
  const pergunta = (chave: string, url: string, init: RequestInit, le?: (r: Response) => Promise<boolean>) =>
    testes.push(
      fetch(url, { ...init, cache: "no-store", signal: AbortSignal.timeout(15_000) })
        .then(async (r): Promise<Teste> => {
          const vale = le ? await le(r) : r.ok;
          if (!vale && r.status >= 500)
            return { chave, estado: "sem_resposta", nota: `O serviço respondeu ${r.status}` };
          return { chave, estado: vale ? "ok" : "recusada", nota: vale ? "Aceita agora" : `Recusada (${r.status})` };
        })
        .catch((): Teste => ({ chave, estado: "sem_resposta", nota: "O serviço não respondeu" })),
    );

  const ref = env.SUPABASE_REF || /^https:\/\/([a-z0-9]{20})\.supabase\.co/.exec(env.SUPABASE_URL ?? "")?.[1];
  // Só fala com o domínio do Supabase: o endereço vem do cofre, e o cofre pode ter sido preenchido errado.
  if (ref && /^[a-z0-9]{20}$/.test(ref)) {
    for (const k of ["SUPABASE_SERVICE_ROLE_KEY", "SUPABASE_SERVICE_ROLE", "SUPABASE_ANON_KEY"])
      if (env[k]) pergunta(k, `https://${ref}.supabase.co/auth/v1/settings`, { headers: { apikey: env[k] } });
    for (const k of ["SUPABASE_MGMT_TOKEN", "SUPABASE_ACCESS_TOKEN"])
      if (env[k])
        pergunta(k, `https://api.supabase.com/v1/projects/${ref}`, { headers: { Authorization: `Bearer ${env[k]}` } });
  }
  for (const k of ["STRIPE_SECRET_KEY", "STRIPE_RESTRICTED_KEY"])
    if (env[k])
      pergunta(
        k,
        "https://api.stripe.com/v1/products?limit=1",
        { headers: { Authorization: `Bearer ${env[k]}` } },
        // 403 = a chave vale, mas é restrita e não lista produtos.
        async (r) => r.ok || r.status === 403,
      );
  if (env.TURNSTILE_SECRET_KEY && !veioCifrado(env.TURNSTILE_SECRET_KEY))
    pergunta(
      "TURNSTILE_SECRET_KEY",
      "https://challenges.cloudflare.com/turnstile/v0/siteverify",
      { method: "POST", body: new URLSearchParams({ secret: env.TURNSTILE_SECRET_KEY, response: "teste" }) },
      async (r) => {
        const j = (await r.json().catch(() => ({}))) as { "error-codes"?: string[] };
        return !j["error-codes"]?.some((c) => c.includes("secret"));
      },
    );
  return NextResponse.json({ testes: await Promise.all(testes), em: new Date().toISOString() });
}
