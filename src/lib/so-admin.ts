// biome-ignore lint/correctness/noUndeclaredDependencies: "server-only" vem junto com o Next
import "server-only";

import { NextResponse } from "next/server";

import type { User } from "@supabase/supabase-js";

import { ehAdmin } from "@/lib/papel";
import { rateLimit } from "@/lib/rate-limit";
import { createClient } from "@/lib/supabase/server";

/** Porta das rotas do cofre: administrador, mesma origem e no máximo `max` pedidos por minuto. */
export async function soAdmin(
  req: Request,
  balde: string,
  max: number,
): Promise<{ user: User } | { erro: NextResponse }> {
  const nega = (error: string, status: number) => ({ erro: NextResponse.json({ error }, { status }) });
  const origem = req.headers.get("origin");
  if (req.method !== "GET" && origem && new URL(origem).host !== req.headers.get("host"))
    return nega("origem não permitida", 403);
  const {
    data: { user },
  } = await (await createClient()).auth.getUser();
  if (!user) return nega("não autenticado", 401);
  if (!ehAdmin(user)) return nega("acesso restrito", 403);
  if (!(await rateLimit(`${balde}:${user.id}`, max, 60_000)).ok) return nega("Muitos pedidos. Espere um minuto.", 429);
  return { user };
}
