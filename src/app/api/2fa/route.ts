import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import { ehAdmin } from "@/lib/papel";
import { rateLimit } from "@/lib/rate-limit";
import { COOKIE_2FA, conferirCodigo, criarProva, pedirCodigo, provaValida, VALIDADE_2FA_S } from "@/lib/segundo-fator";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// POST {} pede o código no Telegram; POST { desafio, codigo } confere e grava a prova em cookie HttpOnly.
export async function POST(req: Request) {
  const {
    data: { user },
  } = await (await createClient()).auth.getUser();
  if (!user?.email) return NextResponse.json({ erro: "Entre na sua conta primeiro." }, { status: 401 });

  const pote = await cookies();
  if (!ehAdmin(user) || (await provaValida(pote.get(COOKIE_2FA)?.value, user.id)))
    return NextResponse.json({ liberado: true });

  const b = (await req.json().catch(() => ({}))) as { desafio?: unknown; codigo?: unknown };
  if (b.codigo === undefined) {
    if (!(await rateLimit(`2fa-pedir:${user.id}`, 5, 900_000)).ok)
      return NextResponse.json({ erro: "Muitos pedidos de código. Espere 15 minutos." }, { status: 429 });
    const r = await pedirCodigo(user.email);
    return r.desafio ? NextResponse.json({ desafio: r.desafio }) : NextResponse.json({ erro: r.erro }, { status: 502 });
  }

  if (!(await rateLimit(`2fa-conferir:${user.id}`, 8, 900_000)).ok)
    return NextResponse.json({ erro: "Muitas tentativas. Espere 15 minutos." }, { status: 429 });
  if (!(await conferirCodigo(user.email, String(b.desafio ?? ""), String(b.codigo))))
    return NextResponse.json({ erro: "Código inválido ou vencido." }, { status: 401 });

  pote.set(COOKIE_2FA, await criarProva(user.id), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: VALIDADE_2FA_S,
  });
  return NextResponse.json({ liberado: true });
}

// Ao sair da conta.
export async function DELETE() {
  (await cookies()).delete(COOKIE_2FA);
  return NextResponse.json({ ok: true });
}
