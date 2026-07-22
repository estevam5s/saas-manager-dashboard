import { NextResponse, type NextRequest } from "next/server";

import { createServerClient } from "@supabase/ssr";

import { customerRouteMinRank, rankOf } from "@/lib/plan-features";

const LOGIN_PATH = "/auth/v1/login";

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
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        },
      },
    },
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { pathname } = request.nextUrl;
  const isAuthRoute = pathname.startsWith("/auth");

  // Clientes (role != admin) não acessam os módulos de gestão do admin → vão p/ planos
  const ADMIN_ONLY = ["/dashboard/default", "/dashboard/agents", "/dashboard/finance", "/dashboard/analytics", "/dashboard/products", "/dashboard/crm", "/dashboard/users", "/dashboard/roles", "/dashboard/logistics", "/dashboard/offers", "/dashboard/campaigns", "/dashboard/incidents", "/dashboard/invoice", "/dashboard/chat", "/dashboard/mail", "/dashboard/productivity", "/dashboard/academy", "/dashboard/calendar", "/dashboard/feedback", "/dashboard/marca"];

  // Protege as rotas internas: sem sessão → login
  if (pathname.startsWith("/dashboard") && !user) {
    return NextResponse.redirect(new URL(LOGIN_PATH, request.url));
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
      } else if (ADMIN_ONLY.some((p) => pathname === p || pathname.startsWith(p + "/"))) {
        // Módulo exclusivo do admin (ou detalhe sensível) → cliente vai p/ planos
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
