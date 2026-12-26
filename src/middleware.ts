import { type NextRequest, NextResponse } from "next/server";

import { createServerClient } from "@supabase/ssr";

import { customerRouteMinRank, rankOf } from "@/lib/plan-features";
import { COOKIE_2FA, faltaSegundoFator } from "@/lib/segundo-fator";

const LOGIN_PATH = "/auth/v1/login";
// APIs que o site público usa e que não mostram dado do painel.
const API_SEM_2FA = ["/api/2fa", "/api/public", "/api/track", "/api/feedback", "/api/webhook", "/api/telegram"];

export async function middleware(request: NextRequest) {
  // Subdomínio da vitrine pública: vitrine.<domínio> serve o catálogo na raiz.
  const hostname = (request.headers.get("host") || "").split(":")[0];
  if (hostname.startsWith("vitrine.")) {
    const p = request.nextUrl.pathname;
    if (p === "/" || (!p.startsWith("/vitrine") && !p.startsWith("/_next") && !p.startsWith("/api"))) {
      const target = request.nextUrl.clone();
      target.pathname = `/vitrine${p === "/" ? "" : p}`;
      return NextResponse.rewrite(target);
    }
  }

  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          for (const { name, value } of cookiesToSet) request.cookies.set(name, value);
          response = NextResponse.next({ request });
          for (const { name, value, options } of cookiesToSet) response.cookies.set(name, value, options);
        },
      },
    },
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { pathname } = request.nextUrl;
  const isAuthRoute = pathname.startsWith("/auth");

  // Protege as rotas internas: sem sessão → login
  if (pathname.startsWith("/dashboard") && !user) {
    return NextResponse.redirect(new URL(LOGIN_PATH, request.url));
  }

  // Administrador só com a senha não abre o painel, não usa a API nem dispara ação do servidor.
  const api = pathname.startsWith("/api/") && !API_SEM_2FA.some((p) => pathname === p || pathname.startsWith(`${p}/`));
  const painel = pathname.startsWith("/dashboard");
  const acao = request.headers.has("next-action");
  if (user && (api || painel || acao) && (await faltaSegundoFator(user, request.cookies.get(COOKIE_2FA)?.value))) {
    if (!painel || acao) return NextResponse.json({ error: "Confirme o segundo fator em /2fa." }, { status: 403 });
    const alvo = new URL("/2fa", request.url);
    alvo.searchParams.set("redirect", pathname + request.nextUrl.search);
    return NextResponse.redirect(alvo);
  }

  // Roteamento por papel + plano: admin tem acesso total; cliente acessa só o que o plano libera.
  if (user && pathname.startsWith("/dashboard")) {
    const role = (user.app_metadata as any)?.role;
    if (role !== "admin") {
      const minRank = customerRouteMinRank(pathname); // match exato p/ rotas liberáveis a clientes
      if (minRank !== null) {
        // Rota incluída em algum plano — exige o rank mínimo
        if (minRank > 0) {
          const { data: sub } = await supabase.from("subscriptions").select("plan_slug").maybeSingle();
          if (rankOf(sub?.plan_slug) < minRank) {
            return NextResponse.redirect(new URL("/dashboard/billing?upgrade=1", request.url));
          }
        }
      } else if (pathname !== "/dashboard") {
        // Lista de permitidas: tudo o que não está em CUSTOMER_ROUTE_MIN_RANK é só do admin
        // (cofre, backups, CLI, admin, usuários...). Cliente vai para os planos.
        return NextResponse.redirect(new URL("/dashboard/billing", request.url));
      }
    }
  }

  // Já logado e indo para login/registro → vai para o painel adequado
  if (isAuthRoute && user) {
    return NextResponse.redirect(new URL("/dashboard/default", request.url));
  }

  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
