import { NextResponse } from "next/server";

import { createClient } from "@/lib/supabase/server";

/** Só caminhos internos: "/x" sim; "//host", "@host" ou URL completa não. */
function caminhoSeguro(v: string | null) {
  return v && /^\/(?!\/)[^\s\\]*$/.test(v) ? v : "/dashboard/default";
}

// Troca o code do OAuth (Google/GitHub) por uma sessão e redireciona para o app.
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = caminhoSeguro(searchParams.get("next"));
  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    // O administrador passa pelo segundo fator também quando entra por OAuth: o middleware cuida disso.
    if (!error) return NextResponse.redirect(new URL(next, origin));
  }
  return NextResponse.redirect(new URL("/auth/v1/login?error=auth_callback", origin));
}
