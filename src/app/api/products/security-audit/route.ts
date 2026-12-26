import { NextResponse } from "next/server";

import { ehAdmin } from "@/lib/papel";
import { createAdminClient, createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

type Finding = { sev: string; title: string; owasp?: string; status: string };

// Auditoria defensiva AO VIVO: inspeciona cabeçalhos de segurança, TLS e exposições comuns
// da URL pública do SaaS (não invasivo — apenas GET + análise de headers/corpo).
async function auditUrl(url: string) {
  const checks: Record<string, string> = {};
  const findings: Finding[] = [];
  const t0 = Date.now();
  let res: Response;
  try {
    res = await fetch(url, {
      redirect: "follow",
      headers: { "User-Agent": "saas-manager-pentest/1.0" },
      signal: AbortSignal.timeout(20_000),
    });
  } catch (e: any) {
    return {
      audited: true,
      audited_at: new Date().toISOString(),
      status: "unknown" as const,
      grade: "?",
      summary: `Site inacessível: ${e.message}`,
      checks,
      findings,
      live: { error: e.message },
    };
  }
  const h = res.headers;
  const ttfb = Date.now() - t0;
  const body = await res.text().catch(() => "");
  const isHttps = url.startsWith("https://");

  // helpers
  const has = (k: string) => !!h.get(k);
  const add = (ok: boolean, sev: string, title: string, owasp: string) => {
    if (!ok) findings.push({ sev, title, owasp, status: "open" });
  };

  // 1) HTTPS + HSTS
  checks.https = isHttps ? "ok" : "critical";
  add(isHttps, "high", "Site não força HTTPS", "A02:2021");
  const hsts = has("strict-transport-security");
  checks.hsts = hsts ? "ok" : "attention";
  add(hsts, "medium", "Sem HSTS (Strict-Transport-Security)", "A05:2021");

  // 2) Headers de segurança
  const csp = has("content-security-policy");
  checks.csp = csp ? "ok" : "attention";
  add(csp, "medium", "Sem Content-Security-Policy", "A05:2021");

  const xfo = has("x-frame-options") || (h.get("content-security-policy") || "").includes("frame-ancestors");
  checks.clickjacking = xfo ? "ok" : "attention";
  add(xfo, "medium", "Sem proteção de clickjacking (X-Frame-Options/frame-ancestors)", "A05:2021");

  const xcto = (h.get("x-content-type-options") || "").toLowerCase().includes("nosniff");
  checks.nosniff = xcto ? "ok" : "attention";
  add(xcto, "low", "Sem X-Content-Type-Options: nosniff", "A05:2021");

  const refpol = has("referrer-policy");
  checks.referrer = refpol ? "ok" : "low_issue";
  add(refpol, "low", "Sem Referrer-Policy", "A05:2021");

  const permpol = has("permissions-policy");
  checks.permissions = permpol ? "ok" : "low_issue";

  // 3) Exposição de tecnologia (fingerprint) — informativo
  const leak = h.get("server") || h.get("x-powered-by");
  checks.headers = xcto && (csp || xfo) ? "ok" : "attention";
  if (leak)
    findings.push({ sev: "info", title: `Header revela tecnologia: ${leak}`, owasp: "A05:2021", status: "open" });

  // 4) Segredos expostos no HTML (heurística defensiva)
  const secretRe =
    /(sk_live_[A-Za-z0-9]{10,}|rk_live_[A-Za-z0-9]{10,}|service_role|SUPABASE_SERVICE_ROLE|-----BEGIN (RSA |EC )?PRIVATE KEY-----|AKIA[0-9A-Z]{16})/;
  const secretLeak = secretRe.test(body);
  checks.secrets = secretLeak ? "critical" : "ok";
  add(!secretLeak, "critical", "Possível segredo exposto no HTML público", "A02:2021");

  // 5) Cookies com flags seguras
  const setCookie = h.get("set-cookie") || "";
  if (setCookie) {
    const secureCookie = /secure/i.test(setCookie) && /httponly/i.test(setCookie);
    checks.cookies = secureCookie ? "ok" : "attention";
    add(secureCookie, "low", "Cookies sem flags Secure/HttpOnly", "A05:2021");
  } else {
    checks.cookies = "n/a";
  }

  // nota final
  const weights: Record<string, number> = { critical: 40, high: 20, medium: 10, low: 4, info: 0 };
  const penalty = findings.reduce((t, f) => t + (weights[f.sev] ?? 0), 0);
  const score = Math.max(0, 100 - penalty);
  const grade = score >= 90 ? "A" : score >= 80 ? "B" : score >= 65 ? "C" : score >= 45 ? "D" : "F";
  const status = findings.some((f) => f.sev === "critical")
    ? "critical"
    : findings.some((f) => f.sev === "high" || f.sev === "medium")
      ? "attention"
      : "ok";
  const open = findings.length;
  const summary = `Auditoria ao vivo (headers/TLS/exposições): ${open === 0 ? "nenhum problema detectado" : `${open} ponto(s) a melhorar`}. Score ${score}/100.`;

  return {
    audited: true,
    audited_at: new Date().toISOString(),
    status,
    grade,
    score,
    summary,
    checks,
    findings,
    live: { http_status: res.status, ttfb_ms: ttfb, https: isHttps, hsts, csp },
    residual: ["Auditoria de headers é superficial; rode a skill /saas-security-pentest para RLS, webhooks e SSRF."],
  };
}

export async function POST(req: Request) {
  const { slug } = (await req.json().catch(() => ({}))) as { slug?: string };
  if (!slug) return NextResponse.json({ error: "slug obrigatório" }, { status: 400 });

  // exige usuário autenticado no painel
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  if (!ehAdmin(user)) return NextResponse.json({ error: "acesso restrito" }, { status: 403 });

  const admin = createAdminClient();
  const { data: product } = await admin
    .from("saas_products")
    .select("id,slug,domain,vercel_url,social")
    .eq("slug", slug)
    .maybeSingle();
  if (!product) return NextResponse.json({ error: "produto não encontrado" }, { status: 404 });
  const url = product.vercel_url || (product.domain ? `https://${product.domain}` : null);
  if (!url) return NextResponse.json({ error: "produto sem URL pública para auditar" }, { status: 400 });

  const security = await auditUrl(url);
  // grava em social.security (mescla o social existente)
  const social = { ...(product.social || {}), security };
  await admin.from("saas_products").update({ social }).eq("id", product.id);

  return NextResponse.json({ ok: true, security });
}
