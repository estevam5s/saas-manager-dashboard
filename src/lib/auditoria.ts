import { lookup } from "node:dns/promises";
import { isIP } from "node:net";

/** Auditoria de fora: só abre a página inicial e os scripts dela, como um navegador. Não tenta caminhos escondidos. */
export type Achado = {
  sev: "critical" | "high" | "medium" | "low" | "info";
  title: string;
  owasp?: string;
  status: "open";
};
export type Auditoria = {
  audited: true;
  audited_at: string;
  status: "ok" | "attention" | "critical" | "unknown";
  grade: string;
  score?: number;
  summary: string;
  checks: Record<string, string>;
  findings: Achado[];
  live: Record<string, unknown>;
  residual: string[];
};

const AGENTE = "Mozilla/5.0 (compatible; SaastraAuditoria/2.0; +https://manager.sysresearch.com.br)";
const interno = (ip: string) =>
  /^(0\.|10\.|127\.|169\.254\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\.|22[4-9]\.|2[3-5]\d\.)/.test(
    ip,
  ) || /^(::1?$|f[cd]|fe[89ab]|::ffff:)/i.test(ip);

/** O endereço vem do cadastro: nunca deixa o servidor abrir a rede interna. */
async function endereco(u: string): Promise<URL> {
  const url = new URL(u);
  if (!["http:", "https:"].includes(url.protocol) || url.port || isIP(url.hostname.replace(/[[\]]/g, "")))
    throw new Error("endereço não permitido");
  const ips = await lookup(url.hostname, { all: true });
  if (!ips.length || ips.some((i) => interno(i.address))) throw new Error("endereço não permitido");
  return url;
}

async function abrir(u: string, extra: Record<string, string> = {}): Promise<{ res: Response; url: string }> {
  let atual = u;
  for (let i = 0; i < 6; i++) {
    const url = await endereco(atual);
    const res = await fetch(url, {
      redirect: "manual",
      headers: { "User-Agent": AGENTE, Accept: "text/html,*/*;q=0.8", ...extra },
      signal: AbortSignal.timeout(20_000),
    });
    const para = res.headers.get("location");
    if (res.status < 300 || res.status > 399 || !para) return { res, url: url.href };
    atual = new URL(para, url).href;
  }
  throw new Error("redirecionamentos demais");
}

const SEGREDOS: [RegExp, string][] = [
  [/\b(?:sk|rk)_live_[A-Za-z0-9]{16,}/, "chave secreta da Stripe"],
  [/\bwhsec_[A-Za-z0-9]{24,}/, "segredo de webhook da Stripe"],
  [/-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----[\s\S]{40}/, "chave privada"],
  [/\bAKIA[0-9A-Z]{16}\b/, "chave da AWS"],
  [/\b(?:ghp|gho|ghs)_[A-Za-z0-9]{36}\b|\bgithub_pat_[A-Za-z0-9_]{60,}/, "token do GitHub"],
  [/\bsbp_[a-f0-9]{40}\b|\bsb_secret_[A-Za-z0-9_-]{20,}/, "chave secreta do Supabase"],
  [/\bnvapi-[A-Za-z0-9_-]{40,}|\bsk-(?:ant|proj|or)-[A-Za-z0-9_-]{30,}/, "chave de inteligência artificial"],
];
/** A chave anon do Supabase é pública por desenho; a service_role não. A diferença está dentro do JWT. */
export function acharSegredo(texto: string): string | null {
  for (const [re, nome] of SEGREDOS) if (re.test(texto)) return nome;
  for (const [, corpo] of texto.matchAll(/\beyJ[A-Za-z0-9_-]{10,}\.(eyJ[A-Za-z0-9_-]{20,})\.[A-Za-z0-9_-]{20,}/g)) {
    try {
      if (JSON.parse(Buffer.from(corpo, "base64url").toString()).role === "service_role")
        return "chave service_role do Supabase";
    } catch {
      /* não era JWT */
    }
  }
  return null;
}

const PESO = { critical: 40, high: 20, medium: 10, low: 4, info: 0 } as const;

export async function auditar(alvo: string): Promise<Auditoria> {
  const checks: Record<string, string> = {};
  const findings: Achado[] = [];
  const em = new Date().toISOString();
  const cheque = (nome: string, ok: boolean, sev: Achado["sev"], title: string, owasp = "A05:2021") => {
    checks[nome] = ok
      ? "ok"
      : sev === "critical"
        ? "critical"
        : sev === "low" || sev === "info"
          ? "low_issue"
          : "attention";
    if (!ok) findings.push({ sev, title, owasp, status: "open" });
  };
  const t0 = Date.now();
  let res: Response;
  let url: string;
  let corpo: string;
  try {
    ({ res, url } = await abrir(alvo));
    corpo = (await res.text()).slice(0, 3_000_000);
  } catch (e) {
    const motivo = e instanceof Error ? e.message : "sem resposta";
    return {
      audited: true,
      audited_at: em,
      status: "unknown",
      grade: "?",
      summary: `O site não abriu: ${motivo}`,
      checks,
      findings,
      live: { error: motivo },
      residual: [],
    };
  }
  const ms = Date.now() - t0;
  const h = res.headers;
  const csp = h.get("content-security-policy") ?? "";
  const hsts = Number(/max-age=(\d+)/i.exec(h.get("strict-transport-security") ?? "")?.[1] ?? 0);

  cheque("https", url.startsWith("https://"), "high", "O site abre sem HTTPS", "A02:2021");
  const semTls = await fetch(await endereco(`http://${new URL(url).host}/`), {
    redirect: "manual",
    headers: { "User-Agent": AGENTE },
    signal: AbortSignal.timeout(10_000),
  }).catch(() => null);
  if (semTls)
    cheque(
      "http_para_https",
      semTls.status >= 300 && semTls.status < 400 && (semTls.headers.get("location") ?? "").startsWith("https://"),
      "high",
      "O endereço http não leva para https",
      "A02:2021",
    );
  cheque("hsts", hsts >= 15_552_000, "medium", hsts ? "HSTS vale por menos de 180 dias" : "Falta o cabeçalho HSTS");
  cheque("csp", !!csp, "medium", "Falta Content-Security-Policy");
  if (csp && /script-src[^;]*'unsafe-eval'/.test(csp))
    findings.push({ sev: "info", title: "A CSP permite unsafe-eval nos scripts", owasp: "A05:2021", status: "open" });
  cheque(
    "clickjacking",
    /frame-ancestors/.test(csp) || !!h.get("x-frame-options"),
    "medium",
    "Outra página pode embutir o site (falta frame-ancestors ou X-Frame-Options)",
  );
  cheque(
    "nosniff",
    /nosniff/i.test(h.get("x-content-type-options") ?? ""),
    "low",
    "Falta X-Content-Type-Options: nosniff",
  );
  cheque("referrer", !!h.get("referrer-policy"), "low", "Falta Referrer-Policy");
  cheque("permissions", !!h.get("permissions-policy"), "low", "Falta Permissions-Policy");

  const revela = [h.get("x-powered-by"), /\d/.test(h.get("server") ?? "") ? h.get("server") : null]
    .filter(Boolean)
    .join(", ");
  cheque("tecnologia", !revela, "info", `Os cabeçalhos revelam a tecnologia: ${revela}`);

  const cookies = h.getSetCookie?.() ?? [];
  const fracos = cookies.filter((c) => !/;\s*secure/i.test(c) || !/;\s*samesite/i.test(c)).map((c) => c.split("=")[0]);
  if (cookies.length) cheque("cookies", !fracos.length, "low", `Cookie sem Secure ou SameSite: ${fracos.join(", ")}`);
  else checks.cookies = "n/a";

  const cors = await abrir(url, { Origin: "https://origem-de-teste.example" }).catch(() => null);
  const abre = cors?.res.headers.get("access-control-allow-origin");
  cheque(
    "cors",
    !(
      abre === "https://origem-de-teste.example" && cors?.res.headers.get("access-control-allow-credentials") === "true"
    ),
    "high",
    "Qualquer site pode ler respostas com o login da pessoa (CORS)",
    "A01:2021",
  );

  // Segredos no HTML e nos scripts do próprio site
  const origem = new URL(url).origin;
  const scripts = [
    ...new Set([...corpo.matchAll(/<script[^>]+src=["']([^"']+)["']/gi)].map((m) => new URL(m[1], url).href)),
  ]
    .filter((s) => s.startsWith(origem))
    .slice(0, 25);
  let segredo = acharSegredo(corpo);
  let lidos = 0;
  for (let i = 0; i < scripts.length && !segredo; i += 5) {
    const partes = await Promise.all(
      scripts.slice(i, i + 5).map((s) =>
        fetch(s, { headers: { "User-Agent": AGENTE }, redirect: "error", signal: AbortSignal.timeout(15_000) })
          .then((r) => (r.ok ? r.text() : ""))
          .catch(() => ""),
      ),
    );
    lidos += partes.filter(Boolean).length;
    segredo = partes.map(acharSegredo).find(Boolean) ?? null;
  }
  cheque("secrets", !segredo, "critical", `Segredo à vista no site: ${segredo}`, "A02:2021");

  if (res.status >= 400)
    findings.push({ sev: "high", title: `A página inicial responde ${res.status}`, status: "open" });

  const score = Math.max(0, 100 - findings.reduce((t, f) => t + PESO[f.sev], 0));
  const pontos = findings.filter((f) => f.sev !== "info").length;
  return {
    audited: true,
    audited_at: em,
    status: findings.some((f) => f.sev === "critical")
      ? "critical"
      : findings.some((f) => f.sev === "high" || f.sev === "medium")
        ? "attention"
        : "ok",
    grade: score >= 90 ? "A" : score >= 80 ? "B" : score >= 65 ? "C" : score >= 45 ? "D" : "F",
    score,
    summary: `${pontos ? `${pontos} ponto(s) a melhorar` : "Nenhum problema encontrado"} em ${Object.keys(checks).length} verificações. Nota ${score} de 100.`,
    checks,
    findings,
    live: {
      http_status: res.status,
      ttfb_ms: ms,
      https: url.startsWith("https://"),
      hsts: hsts > 0,
      csp: !!csp,
      scripts: lidos,
    },
    residual: ["Olha o site por fora. Regras do banco (RLS), webhooks e telas com login pedem auditoria no código."],
  };
}
