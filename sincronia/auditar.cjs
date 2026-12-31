"use strict";

// src/lib/auditoria.ts
var import_promises = require("node:dns/promises");
var import_node_net = require("node:net");
var AGENTE = "Mozilla/5.0 (compatible; SaastraAuditoria/2.0; +https://manager.sysresearch.com.br)";
var interno = (ip) => /^(0\.|10\.|127\.|169\.254\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\.|22[4-9]\.|2[3-5]\d\.)/.test(
  ip
) || /^(::1?$|f[cd]|fe[89ab]|::ffff:)/i.test(ip);
async function endereco(u) {
  const url = new URL(u);
  if (!["http:", "https:"].includes(url.protocol) || url.port || (0, import_node_net.isIP)(url.hostname.replace(/[[\]]/g, "")))
    throw new Error("endere\xE7o n\xE3o permitido");
  const ips = await (0, import_promises.lookup)(url.hostname, { all: true });
  if (!ips.length || ips.some((i) => interno(i.address))) throw new Error("endere\xE7o n\xE3o permitido");
  return url;
}
async function abrir(u, extra = {}) {
  let atual = u;
  for (let i = 0; i < 6; i++) {
    const url = await endereco(atual);
    const res = await fetch(url, {
      redirect: "manual",
      headers: { "User-Agent": AGENTE, Accept: "text/html,*/*;q=0.8", ...extra },
      signal: AbortSignal.timeout(2e4)
    });
    const para = res.headers.get("location");
    if (res.status < 300 || res.status > 399 || !para) return { res, url: url.href };
    atual = new URL(para, url).href;
  }
  throw new Error("redirecionamentos demais");
}
var SEGREDOS = [
  [/\b(?:sk|rk)_live_[A-Za-z0-9]{16,}/, "chave secreta da Stripe"],
  [/\bwhsec_[A-Za-z0-9]{24,}/, "segredo de webhook da Stripe"],
  [/-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----[\s\S]{40}/, "chave privada"],
  [/\bAKIA[0-9A-Z]{16}\b/, "chave da AWS"],
  [/\b(?:ghp|gho|ghs)_[A-Za-z0-9]{36}\b|\bgithub_pat_[A-Za-z0-9_]{60,}/, "token do GitHub"],
  [/\bsbp_[a-f0-9]{40}\b|\bsb_secret_[A-Za-z0-9_-]{20,}/, "chave secreta do Supabase"],
  [/\bnvapi-[A-Za-z0-9_-]{40,}|\bsk-(?:ant|proj|or)-[A-Za-z0-9_-]{30,}/, "chave de intelig\xEAncia artificial"]
];
function acharSegredo(texto) {
  for (const [re, nome] of SEGREDOS) if (re.test(texto)) return nome;
  for (const [, corpo] of texto.matchAll(/\beyJ[A-Za-z0-9_-]{10,}\.(eyJ[A-Za-z0-9_-]{20,})\.[A-Za-z0-9_-]{20,}/g)) {
    try {
      if (JSON.parse(Buffer.from(corpo, "base64url").toString()).role === "service_role")
        return "chave service_role do Supabase";
    } catch {
    }
  }
  return null;
}
var PESO = { critical: 40, high: 20, medium: 10, low: 4, info: 0 };
async function auditar(alvo) {
  const checks = {};
  const findings = [];
  const em = (/* @__PURE__ */ new Date()).toISOString();
  const cheque = (nome, ok, sev, title, owasp = "A05:2021") => {
    checks[nome] = ok ? "ok" : sev === "critical" ? "critical" : sev === "low" || sev === "info" ? "low_issue" : "attention";
    if (!ok) findings.push({ sev, title, owasp, status: "open" });
  };
  const t0 = Date.now();
  let res;
  let url;
  let corpo;
  try {
    ({ res, url } = await abrir(alvo));
    corpo = (await res.text()).slice(0, 3e6);
  } catch (e) {
    const motivo = e instanceof Error ? e.message : "sem resposta";
    return {
      audited: true,
      audited_at: em,
      status: "unknown",
      grade: "?",
      summary: `O site n\xE3o abriu: ${motivo}`,
      checks,
      findings,
      live: { error: motivo },
      residual: []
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
    signal: AbortSignal.timeout(1e4)
  }).catch(() => null);
  if (semTls)
    cheque(
      "http_para_https",
      semTls.status >= 300 && semTls.status < 400 && (semTls.headers.get("location") ?? "").startsWith("https://"),
      "high",
      "O endere\xE7o http n\xE3o leva para https",
      "A02:2021"
    );
  cheque("hsts", hsts >= 15552e3, "medium", hsts ? "HSTS vale por menos de 180 dias" : "Falta o cabe\xE7alho HSTS");
  cheque("csp", !!csp, "medium", "Falta Content-Security-Policy");
  if (csp && /script-src[^;]*'unsafe-eval'/.test(csp))
    findings.push({ sev: "info", title: "A CSP permite unsafe-eval nos scripts", owasp: "A05:2021", status: "open" });
  cheque(
    "clickjacking",
    /frame-ancestors/.test(csp) || !!h.get("x-frame-options"),
    "medium",
    "Outra p\xE1gina pode embutir o site (falta frame-ancestors ou X-Frame-Options)"
  );
  cheque(
    "nosniff",
    /nosniff/i.test(h.get("x-content-type-options") ?? ""),
    "low",
    "Falta X-Content-Type-Options: nosniff"
  );
  cheque("referrer", !!h.get("referrer-policy"), "low", "Falta Referrer-Policy");
  cheque("permissions", !!h.get("permissions-policy"), "low", "Falta Permissions-Policy");
  const revela = [h.get("x-powered-by"), /\d/.test(h.get("server") ?? "") ? h.get("server") : null].filter(Boolean).join(", ");
  cheque("tecnologia", !revela, "info", `Os cabe\xE7alhos revelam a tecnologia: ${revela}`);
  const cookies = h.getSetCookie?.() ?? [];
  const fracos = cookies.filter((c) => !/;\s*secure/i.test(c) || !/;\s*samesite/i.test(c)).map((c) => c.split("=")[0]);
  if (cookies.length) cheque("cookies", !fracos.length, "low", `Cookie sem Secure ou SameSite: ${fracos.join(", ")}`);
  else checks.cookies = "n/a";
  const cors = await abrir(url, { Origin: "https://origem-de-teste.example" }).catch(() => null);
  const abre = cors?.res.headers.get("access-control-allow-origin");
  cheque(
    "cors",
    !(abre === "https://origem-de-teste.example" && cors?.res.headers.get("access-control-allow-credentials") === "true"),
    "high",
    "Qualquer site pode ler respostas com o login da pessoa (CORS)",
    "A01:2021"
  );
  const origem = new URL(url).origin;
  const scripts = [
    ...new Set([...corpo.matchAll(/<script[^>]+src=["']([^"']+)["']/gi)].map((m) => new URL(m[1], url).href))
  ].filter((s) => s.startsWith(origem)).slice(0, 25);
  let segredo = acharSegredo(corpo);
  let lidos = 0;
  for (let i = 0; i < scripts.length && !segredo; i += 5) {
    const partes = await Promise.all(
      scripts.slice(i, i + 5).map(
        (s) => fetch(s, { headers: { "User-Agent": AGENTE }, redirect: "error", signal: AbortSignal.timeout(15e3) }).then((r) => r.ok ? r.text() : "").catch(() => "")
      )
    );
    lidos += partes.filter(Boolean).length;
    segredo = partes.map(acharSegredo).find(Boolean) ?? null;
  }
  cheque("secrets", !segredo, "critical", `Segredo \xE0 vista no site: ${segredo}`, "A02:2021");
  if (res.status >= 400)
    findings.push({ sev: "high", title: `A p\xE1gina inicial responde ${res.status}`, status: "open" });
  const score = Math.max(0, 100 - findings.reduce((t, f) => t + PESO[f.sev], 0));
  const pontos = findings.filter((f) => f.sev !== "info").length;
  return {
    audited: true,
    audited_at: em,
    status: findings.some((f) => f.sev === "critical") ? "critical" : findings.some((f) => f.sev === "high" || f.sev === "medium") ? "attention" : "ok",
    grade: score >= 90 ? "A" : score >= 80 ? "B" : score >= 65 ? "C" : score >= 45 ? "D" : "F",
    score,
    summary: `${pontos ? `${pontos} ponto(s) a melhorar` : "Nenhum problema encontrado"} em ${Object.keys(checks).length} verifica\xE7\xF5es. Nota ${score} de 100.`,
    checks,
    findings,
    live: {
      http_status: res.status,
      ttfb_ms: ms,
      https: url.startsWith("https://"),
      hsts: hsts > 0,
      csp: !!csp,
      scripts: lidos
    },
    residual: ["Olha o site por fora. Regras do banco (RLS), webhooks e telas com login pedem auditoria no c\xF3digo."]
  };
}

// sincronia/auditar.ts
auditar(process.env.ALVO).then((r) => console.log(JSON.stringify(r)), (e) => {
  console.error(String(e));
  process.exit(1);
});
