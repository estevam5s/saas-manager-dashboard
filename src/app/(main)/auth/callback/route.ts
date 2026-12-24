import { NextResponse } from "next/server";

import { createClient } from "@/lib/supabase/server";
import { isAdminEmail } from "@/lib/tfa";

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
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      // O administrador passa pelo segundo fator também quando entra por OAuth.
      const destino = isAdminEmail(data.user?.email) ? `/2fa?redirect=${encodeURIComponent(next)}` : next;
      return NextResponse.redirect(new URL(destino, origin));
    }
  }
  return NextResponse.redirect(new URL("/auth/v1/login?error=auth_callback", origin));
}
