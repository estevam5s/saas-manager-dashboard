#!/usr/bin/env node
import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
/**
 * saas — SaaS Manager CLI (v3)
 * Hub de engenharia e negócios: Dashboard Global, Produtos+Código+CI/CD, Infra & Deploy,
 * Engenharia de Dados, Marketing & Suporte e Configurações.
 * Login (email+senha) → puxa TODOS os dados dos seus SaaS, código-fonte e variáveis de ambiente.
 * Sem dependências externas (Node >= 18). Estilo caixas ASCII/Unicode.
 */
import readline from "node:readline";

const VERSION = "3.0.0";

// ─────────────────────────── cores / ui ───────────────────────────
const C = {
  reset: "\x1b[0m",
  bold: "\x1b[1m",
  dim: "\x1b[2m",
  italic: "\x1b[3m",
  red: "\x1b[31m",
  green: "\x1b[32m",
  yellow: "\x1b[33m",
  blue: "\x1b[34m",
  magenta: "\x1b[35m",
  cyan: "\x1b[36m",
  white: "\x1b[37m",
  gray: "\x1b[90m",
  orange: "\x1b[38;5;208m",
};
const paint = (s, ...c) => c.join("") + s + C.reset;
const strip = (s) => String(s).replace(new RegExp(`${String.fromCharCode(27)}\\[[0-9;]*m`, "g"), "");
const vlen = (s) => {
  const t = strip(s);
  let n = 0;
  for (const ch of t)
    n += ch === "\u{FE0F}" || /[\u{1F000}-\u{1FFFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}]/u.test(ch) ? 2 : 1;
  return n;
};
const pad = (s, n) => s + " ".repeat(Math.max(0, n - vlen(s)));
const trunc = (v, n) => {
  const s = String(v ?? "");
  return s.length > n ? s.slice(0, n - 1) + "…" : s;
};
const clear = () => process.stdout.write("\x1b[2J\x1b[H");

const WIDTH = 68;
function panel(title, lines, color = C.cyan) {
  const w = WIDTH,
    out = [];
  out.push(paint("+" + "-".repeat(w) + "+", color));
  out.push(paint("| ", color) + paint(pad(title, w - 2), C.bold) + paint(" |", color));
  out.push(paint("+" + "-".repeat(w) + "+", color));
  for (const l of lines) {
    if (l === "---") {
      out.push(paint("| " + "-".repeat(w - 2) + " |", color));
      continue;
    }
    out.push(paint("| ", color) + pad(l, w - 2) + paint(" |", color));
  }
  out.push(paint("+" + "-".repeat(w) + "+", color));
  return out.join("\n");
}
function bar(valor, width = 22, color = C.green) {
  const pct = Math.max(0, Math.min(100, Number(valor) || 0));
  const fill = Math.round((pct / 100) * width);
  return paint("■".repeat(fill), color) + paint("░".repeat(width - fill), C.gray);
}
// linha de item de menu rica: [n] emoji  Título — descrição
function item(n, emoji, title, desc, keyColor = C.cyan) {
  return `  ${paint("[" + n + "]", keyColor, C.bold)} ${emoji} ${paint(pad(title, 22), C.white, C.bold)} ${paint("· " + desc, C.gray)}`;
}
function banner() {
  const art = [
    "  ███████╗ █████╗  █████╗ ███████╗   ███╗   ███╗ ██████╗  ██████╗",
    "  ██╔════╝██╔══██╗██╔══██╗██╔════╝   ████╗ ████║██╔════╝ ██╔════╝",
    "  ███████╗███████║███████║███████╗   ██╔████╔██║██║  ███╗██║     ",
    "  ╚════██║██╔══██║██╔══██║╚════██║   ██║╚██╔╝██║██║   ██║██║     ",
    "  ███████║██║  ██║██║  ██║███████║   ██║ ╚═╝ ██║╚██████╔╝╚██████╗",
    "  ╚══════╝╚═╝  ╚═╝╚═╝  ╚═╝╚══════╝   ╚═╝     ╚═╝ ╚═════╝  ╚═════╝",
  ];
  console.log("\n" + art.map((l) => paint(l, C.orange, C.bold)).join("\n"));
}

// ─────────────────────────── config ───────────────────────────
const CFG_DIR = path.join(os.homedir(), ".config", "saas-manager");
const CFG_PATH = path.join(CFG_DIR, "config.json");
const LEGACY = path.join(os.homedir(), ".saas-cli.json");
const DEFAULT_BASE = process.env.SAAS_API_BASE || "https://manager.sysresearch.com.br";
function loadCfg() {
  for (const p of [CFG_PATH, LEGACY]) {
    try {
      return JSON.parse(fs.readFileSync(p, "utf-8"));
    } catch {
      /* */
    }
  }
  return {};
}
function saveCfg(cfg) {
  try {
    fs.mkdirSync(CFG_DIR, { recursive: true });
    fs.writeFileSync(CFG_PATH, JSON.stringify(cfg, null, 2), { mode: 0o600 });
  } catch {
    /* */
  }
}
const cfg = loadCfg();
if (!cfg.base) cfg.base = DEFAULT_BASE;

// ─────────────────────────── input ───────────────────────────
const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
const ask = (q) => new Promise((res) => rl.question(paint(q, C.yellow), (a) => res(a.trim())));
function askHidden(q) {
  return new Promise((res) => {
    process.stdout.write(paint(q, C.yellow));
    const onData = () => process.stdout.write("\x1b[2K\x1b[200D" + paint(q, C.yellow) + "•".repeat(rl.line.length));
    process.stdin.on("data", onData);
    rl.question("", (v) => {
      process.stdin.removeListener("data", onData);
      process.stdout.write("\n");
      res(v);
    });
  });
}
const pause = () => ask(paint("\n  ↵ Enter para continuar ", C.gray));

// ─────────────────────────── api ───────────────────────────
async function api(pathname, { method = "GET", body, raw = false } = {}) {
  const headers = {};
  if (cfg.token) {
    headers["Authorization"] = `Bearer ${cfg.token}`;
    if (cfg.prova) headers["x-prova-2fa"] = cfg.prova;
  } else if (cfg.key) headers["x-admin-key"] = cfg.key;
  if (body) headers["Content-Type"] = "application/json";
  const res = await fetch(cfg.base + pathname, { method, headers, body: body ? JSON.stringify(body) : undefined });
  if (raw) return res;
  const text = await res.text();
  let json;
  try {
    json = JSON.parse(text);
  } catch {
    json = { error: text };
  }
  if (!res.ok) throw new Error(json?.error || `HTTP ${res.status}`);
  return json;
}
const money = (n) =>
  "R$ " + (Number(n) || 0).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const statusDot = (s) => ({ ativo: "🟢", beta: "🟡", desenvolvimento: "🟡", pausado: "🔴" })[s] || "⚪";
const statusColor = (s) => ({ ativo: C.green, beta: C.cyan, desenvolvimento: C.yellow, pausado: C.red })[s] || C.gray;
const ciIcon = (c) =>
  c === "success"
    ? paint("✅", C.green)
    : c === "failure"
      ? paint("❌", C.red)
      : c === "cancelled"
        ? paint("⚪", C.gray)
        : paint("🟡", C.yellow);

// ─────────────────────────── login ───────────────────────────
async function doLogin() {
  clear();
  banner();
  console.log(paint("\n  SaaS Manager CLI", C.cyan, C.bold) + paint(`  ·  v${VERSION}  ·  ${cfg.base}\n`, C.gray));
  console.log(panel("🔐  LOGIN", ["Entre com seu e-mail e senha de administrador."], C.magenta) + "\n");
  const email = await ask("  E-mail: ");
  const password = await askHidden("  Senha:  ");
  process.stdout.write(paint("\n  Autenticando…", C.gray));
  try {
    const entrar = async (extra = {}) => {
      const r = await fetch(cfg.base + "/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, ...extra }),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j?.error || "falha no login");
      return j;
    };
    let j = await entrar();
    if (j.precisa_codigo) {
      const codigo = (await ask("\r  Código enviado no Telegram: ")).replace(/\D/g, "");
      j = await entrar({ desafio: j.desafio, codigo });
    }
    cfg.token = j.token;
    cfg.prova = j.prova;
    cfg.user = j.user;
    cfg.key = undefined;
    saveCfg(cfg);
    console.log(paint(`\r  ✔ Bem-vindo, ${j.user?.name || j.user?.email}!            `, C.green, C.bold));
    await new Promise((r) => setTimeout(r, 600));
    return true;
  } catch (e) {
    console.log(paint(`\r  ✖ ${e.message}                         `, C.red));
    await pause();
    return false;
  }
}
async function ensureAuth() {
  if (cfg.key) return true;
  if (cfg.token) {
    try {
      await api("/api/admin/overview");
      return true;
    } catch {
      cfg.token = cfg.prova = undefined;
      saveCfg(cfg);
    }
  }
  return await doLogin();
}

// ─────────────────── 1. DASHBOARD GLOBAL ───────────────────
async function dashboardGlobal() {
  clear();
  const o = await api("/api/admin/overview");
  const t = o.totals;
  const lines = [
    "",
    paint("  [ 💳 FINANCEIRO CONSOLIDADO ]", C.cyan, C.bold),
    `  · MRR Global:  ${paint(pad(money(t.mrr), 18), C.green, C.bold)} · ARR Global: ${paint(money(t.arr), C.green)}`,
    `  · LTV Médio:   ${pad(money(t.ltv), 18)} · Churn:      ${t.churn || 0}%`,
    `  · Clientes:    ${pad(String(t.liveCustomers || t.clients), 18)} · SaaS ativos: ${t.saas}`,
    "",
    paint("  [ 🎯 FATURAMENTO DO MÊS ]", C.cyan, C.bold),
    `  ${bar(o.meta?.pct || 0, 30)} ${o.meta?.pct || 0}% da meta (${money(o.meta?.alvo || 0)})`,
    `  · Receita: ${paint(money(t.monthlyRevenue), C.green)}  · Custo: ${paint(money(t.monthlyCost), C.red)}  · Lucro: ${paint(money(t.lucro), t.lucro >= 0 ? C.green : C.red, C.bold)}`,
    "",
    paint("  [ ⚠️  ALERTAS / STATUS ]", C.cyan, C.bold),
    ...(o.alerts || [])
      .slice(0, 6)
      .map((a) => `  ${a.level === "error" ? "🔴" : a.level === "warn" ? "🟡" : "✅"} ${a.msg}`),
    "",
  ];
  console.log(panel("📊 DASHBOARD GLOBAL DA OPERAÇÃO", lines, C.green));
  const st = Object.entries(o.byStatus || {})
    .map(([k, v]) => statusDot(k) + " " + paint(k, statusColor(k)) + " " + v)
    .join("   ");
  console.log("\n  " + paint("Status:", C.gray) + " " + st);
  await pause();
}

// ─────────────────── 2. MEUS PRODUTOS ───────────────────
async function meusProdutos() {
  while (true) {
    clear();
    const { items } = await api("/api/admin/saas");
    const lines = ["", "  Selecione um item p/ ver métricas, CI/CD, código ou .env:", ""];
    items.forEach((p, i) => {
      const mrr = p.mrr ? money(p.mrr) : "R$ 0";
      lines.push(
        `  ${paint("[" + (i + 1) + "]", C.yellow)} ${statusDot(p.status)} ${paint("[SaaS]", C.cyan)} ${pad(trunc(p.name, 24), 24)} (${pad(mrr, 12)}| ${paint(p.status, statusColor(p.status))})`,
      );
    });
    lines.push(
      "",
      "---",
      `  ${paint("[R]", C.yellow)} Atualizar   ${paint("[E]", C.yellow)} Exportar TODAS as env vars   ${paint("[0]", C.yellow)} Voltar`,
      "",
    );
    console.log(panel("📦 MEUS PRODUTOS E REPOSITÓRIOS", lines, C.cyan));
    const sel = (await ask("\n  Escolha: ")).toLowerCase();
    if (sel === "0" || sel === "") return;
    if (sel === "r") continue;
    if (sel === "e") {
      await exportAllEnv();
      continue;
    }
    const chosen = /^\d+$/.test(sel) ? items[Number(sel) - 1] : items.find((x) => x.slug === sel);
    if (chosen) await saasDetail(chosen.slug);
  }
}

async function saasDetail(slug) {
  while (true) {
    clear();
    const [d, deploys] = await Promise.all([
      api(`/api/admin/saas/${slug}`),
      api(`/api/admin/saas/${slug}/deployments`).catch(() => ({ available: false, runs: [] })),
    ]);
    const p = d.product,
      m = d.metrics?.[0] || {};
    const lines = [
      `  Status: ${paint(String(p.status).toUpperCase(), statusColor(p.status))} | Categoria: ${p.category || "—"} | Atualizado: ${new Date(p.updated_at).toLocaleDateString("pt-BR")}`,
      "---",
      "",
      paint("  [ 💳 STRIPE METRICS ]", C.magenta, C.bold),
      `  · MRR: ${pad(money(m.mrr || 0), 16)} · ARR: ${pad(money(m.arr || 0), 16)} · Assinantes: ${m.clients ?? p.clients ?? 0}`,
      `  · Churn: ${pad((m.churn || 0) + "%", 15)} · Conversão: ${m.conversion || 0}%  · Preço: ${money(p.monthly_price)}/mês`,
      "",
      paint("  [ 🗄️  SUPABASE / POSTGRESQL ]", C.green, C.bold),
      `  · Ref: ${pad(p.supabase_ref || "—", 24)} · Stripe: ${p.stripe_account || "—"}`,
      `  · URL: ${paint(trunc(p.vercel_url || (p.domain ? "https://" + p.domain : "—"), 46), C.blue)}`,
      "",
      paint("  [ 🚀 CI/CD & DEPLOYMENTS (GitHub Actions) ]", C.cyan, C.bold),
      ...(deploys.available && deploys.runs.length
        ? deploys.runs
            .slice(0, 4)
            .map(
              (r) =>
                `  · ${ciIcon(r.conclusion)} ${pad(trunc(r.name || "workflow", 26), 26)} ${paint("#" + r.run_number, C.gray)} ${paint(timeAgo(r.created_at), C.gray)}`,
            )
        : ["  · (sem execuções de CI ou repositório sem Actions)"]),
      "",
      paint("  [ 🔧 ENGENHARIA ]", C.yellow, C.bold),
      `  · Repo: ${trunc(p.repo_url || "—", 50)}`,
      `  · Env vars: ${d.env_vars.length}  · Ofertas: ${d.offers.length}  · Logs: ${d.logs.length}`,
      "---",
      `  ${paint("[1]", C.yellow)} 🔑 Variáveis (.env)   ${paint("[2]", C.yellow)} 📦 Baixar/Clonar código`,
      `  ${paint("[3]", C.yellow)} 🖥️  Abrir no VS Code   ${paint("[4]", C.yellow)} 📜 Ver logs`,
      `  ${paint("[5]", C.yellow)} 🔄 Forçar novo deploy ${paint("[6]", C.yellow)} 🌐 Abrir site`,
      `  ${paint("[7]", C.yellow)} ✏️  Gerenciar          ${paint("[0]", C.yellow)} Voltar à lista`,
    ];
    console.log(panel(`${statusDot(p.status)} DETALHES DO PROJETO: ${p.name}`, lines, C.magenta));
    const a = (await ask("\n  Ação: ")).toLowerCase();
    if (a === "0" || a === "") return;
    if (a === "1") await viewEnvFull(slug);
    else if (a === "2") await cloneOrZip(slug, p);
    else if (a === "3") await openVsCode(slug, p);
    else if (a === "4") await viewSaasLogs(d);
    else if (a === "5") await forceDeploy(slug);
    else if (a === "6") openUrl(p.vercel_url || (p.domain ? "https://" + p.domain : ""));
    else if (a === "7") await manageSaas(slug, p);
  }
}
function timeAgo(iso) {
  const s = (Date.now() - new Date(iso).getTime()) / 1000;
  if (s < 3600) return `há ${Math.round(s / 60)}min`;
  if (s < 86400) return `há ${Math.round(s / 3600)}h`;
  return `há ${Math.round(s / 86400)}d`;
}

async function forceDeploy(slug) {
  const ok = (await ask(paint(`\n  Confirmar re-deploy de ${slug}? (s/N) `, C.yellow))).toLowerCase();
  if (ok !== "s") return;
  process.stdout.write(paint("  Disparando deploy…", C.gray));
  try {
    const r = await api(`/api/admin/saas/${slug}/redeploy`, { method: "POST" });
    console.log(paint(`\r  ✔ ${r.message}      `, C.green, C.bold));
    if (r.run_url) console.log(paint("  " + r.run_url, C.blue));
  } catch (e) {
    console.log(paint(`\r  ✖ ${e.message}                 `, C.red));
  }
  await pause();
}

async function viewEnvFull(slug) {
  clear();
  const d = await api(`/api/admin/saas/${slug}?secrets=1`);
  console.log(
    "\n" +
      paint(`  🔑 Variáveis de ambiente — ${slug}`, C.yellow, C.bold) +
      paint(`  (${d.env_vars.length})\n`, C.gray),
  );
  if (!d.env_vars.length) console.log(paint("  (nenhuma variável cadastrada)", C.gray));
  const byCat = {};
  for (const e of d.env_vars) {
    byCat[e.category] ||= [];
    byCat[e.category].push(e);
  }
  for (const [cat, arr] of Object.entries(byCat)) {
    console.log(paint(`\n  # ${cat}`, C.cyan, C.bold));
    for (const e of arr) console.log(`  ${paint(e.key, C.cyan)}=${e.value ?? ""}`);
  }
  const exp = await ask(paint("\n  [s] salvar .env no diretório atual · Enter volta: ", C.gray));
  if (exp.toLowerCase() === "s") {
    const dest = path.join(process.cwd(), `.env.${slug}`);
    fs.writeFileSync(dest, d.env_vars.map((e) => `${e.key}=${e.value ?? ""}`).join("\n") + "\n", { mode: 0o600 });
    console.log(paint(`  ✔ Salvo em ${dest}`, C.green));
    await pause();
  }
}

async function exportAllEnv() {
  process.stdout.write(paint("\n  ⬇  Exportando TODAS as variáveis de ambiente…", C.gray));
  try {
    const res = await api("/api/admin/env-export?format=env", { raw: true });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const txt = await res.text();
    const dest = path.join(process.cwd(), "all-saas.env");
    fs.writeFileSync(dest, txt, { mode: 0o600 });
    const count = (txt.match(/=====/g) || []).length;
    console.log(
      paint(`\r  ✔ ${count} SaaS exportados → ${dest} (${(txt.length / 1024).toFixed(0)} KB)   `, C.green, C.bold),
    );
  } catch (e) {
    console.log(paint(`\r  ✖ ${e.message}                  `, C.red));
  }
  await pause();
}

async function cloneOrZip(slug, p) {
  clear();
  console.log("\n" + paint(`  📦 Código-fonte — ${p.name}`, C.magenta, C.bold) + "\n");
  console.log(
    `  ${paint("[1]", C.yellow)} git clone (requer git)   ${paint("[2]", C.yellow)} Baixar .zip   ${paint("[3]", C.yellow)} Ver árvore   ${paint("[0]", C.yellow)} Voltar\n`,
  );
  const a = await ask("  > ");
  if (a === "1") {
    if (!p.repo_url) {
      console.log(paint("  ✖ SaaS sem repositório.", C.red));
      return pause();
    }
    const dir = path.join(process.cwd(), slug);
    console.log(paint(`\n  $ git clone ${p.repo_url} ${dir}\n`, C.gray));
    const r = spawnSync("git", ["clone", p.repo_url, dir], { stdio: "inherit" });
    console.log(r.status === 0 ? paint(`\n  ✔ Clonado em ${dir}`, C.green) : paint("\n  ✖ Falha no git clone.", C.red));
    await pause();
  } else if (a === "2") await downloadZip(slug);
  else if (a === "3") await viewTree(slug);
}
async function viewTree(slug) {
  clear();
  process.stdout.write(paint(`  ⬇  Carregando árvore de ${slug}…`, C.gray));
  const tree = await api(`/api/admin/saas/${slug}/source?format=tree`);
  clear();
  console.log(
    "\n" +
      paint(`  📦 ${tree.repo}`, C.magenta, C.bold) +
      paint(`  @${tree.branch} · ${tree.count} arquivos\n`, C.gray),
  );
  tree.files
    .filter((f) => f.type === "file")
    .slice(0, 70)
    .forEach((f) => {
      console.log(`   ${paint(trunc(f.path, 70), C.cyan)} ${paint(f.size ? f.size + "b" : "", C.gray)}`);
    });
  const v = await ask(paint("\n  caminho p/ ver arquivo · Enter volta: ", C.gray));
  if (v) {
    try {
      const f = await api(`/api/admin/saas/${slug}/source?format=file&path=${encodeURIComponent(v)}`);
      clear();
      console.log(paint(`\n  ── ${f.path} (${f.size}b) ──\n`, C.magenta, C.bold));
      console.log(f.content);
    } catch (e) {
      console.log(paint("  ✖ " + e.message, C.red));
    }
    await pause();
  }
}
async function downloadZip(slug) {
  const dest = path.join(process.cwd(), `${slug}-source.zip`);
  process.stdout.write(paint(`\n  ⬇  Baixando ${slug} → ${dest} …`, C.gray));
  try {
    const res = await api(`/api/admin/saas/${slug}/source?format=zip`, { raw: true });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const buf = Buffer.from(await res.arrayBuffer());
    fs.writeFileSync(dest, buf);
    console.log(paint(`\r  ✔ Código salvo: ${dest} (${(buf.length / 1024).toFixed(0)} KB)      `, C.green, C.bold));
  } catch (e) {
    console.log(paint(`\r  ✖ ${e.message}                    `, C.red));
  }
  await pause();
}
function openVsCode(slug, p) {
  const dir = path.join(process.cwd(), slug);
  if (!fs.existsSync(dir)) {
    console.log(paint(`\n  ✖ ./${slug} não existe. Clone o código primeiro (opção 2).`, C.red));
    return pause();
  }
  const r = spawnSync("code", [dir], { stdio: "ignore" });
  console.log(
    r.error ? paint("\n  ✖ Comando 'code' não encontrado.", C.red) : paint(`\n  ✔ Abrindo ${dir} no VS Code…`, C.green),
  );
  return pause();
}
async function viewSaasLogs(d) {
  clear();
  console.log("\n" + paint(`  📜 Logs — ${d.product.name}`, C.cyan, C.bold) + paint(`  (${d.logs.length})\n`, C.gray));
  d.logs.slice(0, 40).forEach((l) => {
    const lvl = { error: C.red, warn: C.yellow, info: C.gray }[l.level] || C.gray;
    console.log(
      `  ${paint(new Date(l.created_at).toLocaleString("pt-BR"), C.gray)} ${paint("●", lvl)} ${l.action} ${paint(trunc(l.detail || "", 44), C.gray)}`,
    );
  });
  if (!d.logs.length) console.log(paint("  (sem logs)", C.gray));
  await pause();
}
async function manageSaas(slug, p) {
  clear();
  console.log("\n" + paint(`  ✏️  Gerenciar ${p.name}`, C.magenta, C.bold) + "\n");
  console.log("  1) Status   2) Preço mensal   3) URL   0) Voltar\n");
  const op = await ask("  > ");
  let patch = null;
  if (op === "1") patch = { status: await ask("  status (ativo/beta/desenvolvimento/pausado): ") };
  else if (op === "2") patch = { monthly_price: Number(await ask("  preço mensal (R$): ")) };
  else if (op === "3") patch = { vercel_url: await ask("  URL (https://…): ") };
  if (patch) {
    try {
      await api(`/api/admin/saas/${slug}`, { method: "PATCH", body: patch });
      console.log(paint("  ✔ Atualizado.", C.green));
    } catch (e) {
      console.log(paint("  ✖ " + e.message, C.red));
    }
    await pause();
  }
}

// ─────────────────── 3. INFRA & DEPLOY ───────────────────
async function infraestrutura() {
  clear();
  process.stdout.write(paint("  ⬇  Consultando infraestrutura…", C.gray));
  let infra;
  try {
    infra = await api("/api/admin/infra");
  } catch (e) {
    console.log(paint("\r  ✖ " + e.message, C.red));
    return pause();
  }
  clear();
  const v = infra.vps || {};
  const verdictColor = v.verdict === "ESTÁVEL" ? C.green : v.verdict === "INSTÁVEL" ? C.red : C.gray;
  const lines = ["", paint("  [ 🖥️  SERVIDOR (VPS) — VERIFICAÇÃO DE ESTABILIDADE ]", C.cyan, C.bold)];
  if (v.available) {
    const cpu = Number(v.cpu?.percent ?? v.cpu) || 0,
      ram = Number(v.ram?.percent ?? v.ram) || 0,
      disk = Number(v.disk?.percent ?? v.disk) || 0;
    lines.push(
      `  ${v.stable ? "🟢" : "🔴"} Estado: ${paint(v.verdict, verdictColor, C.bold)} ${v.hostname ? "· " + v.hostname : ""} ${v.uptime ? "· up " + v.uptime : ""}`,
    );
    lines.push(`    ↳ CPU:   ${bar(cpu, 20, cpu >= 90 ? C.red : C.green)} ${cpu}%`);
    lines.push(`    ↳ RAM:   ${bar(ram, 20, ram >= 90 ? C.red : C.yellow)} ${ram}%`);
    lines.push(`    ↳ Disco: ${bar(disk, 20, disk >= 90 ? C.red : C.magenta)} ${disk}%`);
    if (v.issues?.length) {
      for (const i of v.issues) lines.push(`    ⚠️  ${paint(i, C.yellow)}`);
    } else {
      lines.push(`    ✅ ${paint("Nenhum problema detectado.", C.green)}`);
    }
  } else {
    const estado = infra.configured?.vps ? "indisponível no momento" : "não configurado";
    lines.push(paint(`  · Agente VPS ${estado}.`, C.gray));
  }
  lines.push("", paint("  [ 🐳 CONTAINERS DOCKER ]", C.cyan, C.bold));
  const containers = infra.docker?.containers || [];
  if (containers.length)
    containers.slice(0, 8).forEach((c) => {
      lines.push(
        `  🐳 ${pad(trunc(c.name || c.Names || c.id || "?", 28), 28)} ${paint(c.state || c.State || c.status || "", C.green)}`,
      );
    });
  else lines.push(paint("  · Nenhum container reportado.", C.gray));
  lines.push("", paint("  [ 💾 BACKUPS ]", C.cyan, C.bold));
  const backups = infra.backups?.items || [];
  if (backups.length)
    backups.slice(0, 6).forEach((b) => {
      lines.push(
        `  💾 ${pad(trunc(b.name || b.file || b.id || "?", 34), 34)} ${paint(b.date || b.created_at || "", C.gray)}`,
      );
    });
  else
    lines.push(
      paint(`  · ${infra.configured?.backups ? "Nenhum backup listado." : "API de backup não configurada."}`, C.gray),
    );
  lines.push("", "---", `  ${paint("[R]", C.yellow)} Recarregar   ${paint("[0]", C.yellow)} Voltar`, "");
  console.log(panel("☁️  INFRA & DEPLOY — VPS, DOCKER E BACKUPS", lines, C.blue));
  const a = (await ask("\n  > ")).toLowerCase();
  if (a === "r") return infraestrutura();
}

// ─────────────────── 4. ENGENHARIA DE DADOS ───────────────────
async function engenhariaDados() {
  clear();
  let infra = {};
  try {
    infra = await api("/api/admin/infra");
  } catch {
    /* */
  }
  const containers = infra.docker?.containers || [];
  const find = (kw) => containers.find((c) => (c.name || c.Names || "").toLowerCase().includes(kw));
  const st = (c) => (c ? paint("🟢 ONLINE", C.green) : paint("🟡 não detectado", C.yellow));
  const lines = [
    "",
    paint("  [ AMBIENTES DE PROCESSAMENTO ]", C.cyan, C.bold),
    `  · Apache Spark Cluster:  ${st(find("spark"))}`,
    `  · Hadoop HDFS:           ${st(find("hadoop") || find("hdfs"))}`,
    `  · Jupyter Notebook Lab:  ${st(find("jupyter"))} ${find("jupyter") ? "" : paint("(porta 8888)", C.gray)}`,
    `  · n8n (pipelines):       ${infra.configured?.n8n ? paint("🟢 configurado", C.green) : paint("—", C.gray)}`,
    "",
    paint("  [ BANCOS DE DADOS (SQL) ]", C.cyan, C.bold),
    `  ${paint("[1]", C.yellow)} 🐘 PostgreSQL (produção) — mostrar comando psql`,
    `  ${paint("[2]", C.yellow)} 🪶 SQLite (local/cache)  — mostrar comando`,
    "",
    paint("  [ FERRAMENTAS & OPERAÇÕES ]", C.cyan, C.bold),
    `  ${paint("[3]", C.yellow)} 🛠️  DataForge — verificar sintaxe/build local`,
    `  ${paint("[4]", C.yellow)} 🐳 Subir Data Lab (docker-compose up -d)`,
    `  ${paint("[5]", C.yellow)} 📊 Disparar Pipeline ETL (n8n / cron)`,
    "---",
    `  ${paint("[0]", C.yellow)} Voltar ao menu principal`,
    "",
  ];
  console.log(panel("🗄️  ENGENHARIA DE DADOS & PIPELINES", lines, C.blue));
  const a = (await ask("\n  > ")).toLowerCase();
  if (a === "1") {
    const ref = await ask("  supabase_ref (ex.: abcdef): ");
    console.log(
      paint(`\n  psql "postgresql://postgres:[SENHA]@db.${ref || "<ref>"}.supabase.co:5432/postgres"`, C.green),
    );
    console.log(paint("  (senha do banco no painel Supabase → Database → Connection string)", C.gray));
    await pause();
  } else if (a === "2") {
    console.log(paint("\n  sqlite3 ./local.db   ·   .tables   ·   .schema", C.green));
    await pause();
  } else if (a === "3") {
    console.log(paint("\n  $ dataforge build .   (compilador local — instale o DataForge CLI)", C.gray));
    await pause();
  } else if (a === "4") {
    console.log(paint("\n  $ docker-compose up -d", C.gray));
    const dir = process.cwd();
    if (fs.existsSync(path.join(dir, "docker-compose.yml")) || fs.existsSync(path.join(dir, "docker-compose.yaml"))) {
      spawnSync("docker-compose", ["up", "-d"], { stdio: "inherit" });
    } else console.log(paint("  (nenhum docker-compose.yml no diretório atual)", C.yellow));
    await pause();
  } else if (a === "5") {
    console.log(paint("\n  Dispare o workflow de ETL no n8n (menu Infra → n8n) ou via cron.", C.gray));
    await pause();
  }
}

// ─────────────────── 5. MARKETING & SUPORTE ───────────────────
async function marketingSuporte() {
  clear();
  let o = { totals: {} };
  try {
    o = await api("/api/admin/overview");
  } catch {
    /* */
  }
  const t = o.totals || {};
  const lines = [
    "",
    paint("  [ 🌐 TRÁFEGO WEB / AQUISIÇÃO ]", C.cyan, C.bold),
    `  · SaaS no ar: ${t.saas || 0}   · Clientes totais: ${t.liveCustomers || t.clients || 0}`,
    paint("  · Plausible/GA: integração pendente (configure a chave para dados ao vivo)", C.gray),
    "",
    paint("  [ 📧 INFRA DE EMAIL (Resend/SendGrid) ]", C.cyan, C.bold),
    paint("  · Configure RESEND_API_KEY para métricas de entrega/bounce.", C.gray),
    "",
    paint("  [ 🎫 SUPORTE & TICKETS ]", C.cyan, C.bold),
    ...(o.alerts || [])
      .slice(0, 4)
      .map((a) => `  ${a.level === "error" ? "🔴 [ALTA]" : a.level === "warn" ? "🟡 [MÉDIA]" : "ℹ️  [INFO]"} ${a.msg}`),
    "---",
    `  ${paint("[1]", C.yellow)} 📧 Broadcast de e-mail (em breve — requer Resend)`,
    `  ${paint("[2]", C.yellow)} 🎫 Tickets pendentes (em breve)`,
    `  ${paint("[0]", C.yellow)} Voltar ao menu principal`,
    "",
  ];
  console.log(panel("📢 MARKETING, ANALYTICS E SUPORTE", lines, C.magenta));
  const a = await ask("\n  > ");
  if (a === "1" || a === "2") {
    console.log(paint("\n  Funcionalidade em preparação — depende de integração externa.", C.gray));
    await pause();
  }
}

// ─────────────────── 6. CONFIGURAÇÕES ───────────────────
async function configuracoes() {
  clear();
  console.log(
    "\n" +
      panel(
        "⚙️  CONFIGURAÇÕES & INTEGRAÇÕES",
        [
          `  API base:  ${cfg.base}`,
          `  Sessão:    ${cfg.user?.email || (cfg.key ? "chave de máquina" : "—")}`,
          `  Config:    ${CFG_PATH}`,
          "---",
          item("1", "🔗", "API base", "trocar o endereço da API", C.yellow),
          item("2", "🔑", "Chave de máquina", "usar ADMIN_CLI_KEY (CI/CD)", C.yellow),
          item("3", "📤", "Exportar env vars", "todas as variáveis de todos os SaaS", C.yellow),
          item("4", "🚪", "Logout", "encerrar a sessão", C.yellow),
          item("0", "↩", "Voltar", "", C.yellow),
        ],
        C.gray,
      ),
  );
  const op = await ask("\n  > ");
  if (op === "1") {
    cfg.base = (await ask("  nova base (https://…): ")) || cfg.base;
    saveCfg(cfg);
  } else if (op === "2") {
    cfg.key = await ask("  admin key: ");
    cfg.token = cfg.prova = undefined;
    saveCfg(cfg);
  } else if (op === "3") await exportAllEnv();
  else if (op === "4") {
    cfg.token = cfg.prova = undefined;
    cfg.user = undefined;
    cfg.key = undefined;
    saveCfg(cfg);
    console.log(paint("  ✔ Sessão encerrada.", C.green));
    await pause();
    await ensureAuth();
  }
}

// ─────────────────────────── util ───────────────────────────
function openUrl(url) {
  if (!url) return;
  const cmd = process.platform === "darwin" ? "open" : process.platform === "win32" ? "start" : "xdg-open";
  try {
    spawn(cmd, [url], { detached: true, stdio: "ignore" }).unref();
  } catch {
    /* */
  }
}

// ─────────────────────────── menu principal ───────────────────────────
async function menu() {
  clear();
  banner();
  // linha de status estilo "upstream"
  let statLine = "";
  try {
    const o = await api("/api/admin/overview");
    statLine = `${o.totals.saas} SaaS · MRR ${money(o.totals.mrr)} · ${o.totals.clients} clientes`;
  } catch {
    /* */
  }
  console.log(paint("  SaaS Manager CLI", C.cyan, C.bold) + paint(`  v${VERSION}  ·  ${statLine || cfg.base}`, C.gray));
  const who = cfg.user?.name || cfg.user?.email || (cfg.key ? "máquina" : "Desenvolvedor");
  console.log(
    "\n" +
      panel(
        `👋 Olá, ${who}`,
        [
          "",
          item("1", "📊", "Dashboard Global", "métricas consolidadas (MRR, ARR, meta)"),
          item("2", "📦", "Meus Produtos", "SaaS, repositórios, CI/CD & código"),
          item("3", "☁️ ", "Infra & Deploy", "VPS (estabilidade), Docker & backups"),
          item("4", "🗄️ ", "Engenharia de Dados", "pipelines, Spark, bancos SQL"),
          item("5", "📢", "Marketing & Suporte", "tráfego, e-mails, tickets"),
          item("6", "⚙️ ", "Configurações", "tokens, chaves API e export de .env"),
          item("0", "🚪", "Sair", "encerrar a CLI", C.red),
          "",
        ],
        C.magenta,
      ),
  );
  const op = await ask("\n  Escolha uma opção: ");
  try {
    if (op === "1") await dashboardGlobal();
    else if (op === "2") await meusProdutos();
    else if (op === "3") await infraestrutura();
    else if (op === "4") await engenhariaDados();
    else if (op === "5") await marketingSuporte();
    else if (op === "6") await configuracoes();
    else if (op === "0") {
      console.log(paint("\n  Até logo! 👋\n", C.magenta));
      rl.close();
      process.exit(0);
    }
  } catch (e) {
    console.log(paint("\n  ✖ Erro: " + e.message, C.red));
    if (String(e.message).includes("unauthorized")) {
      cfg.token = cfg.prova = undefined;
      saveCfg(cfg);
      await ensureAuth();
    } else await pause();
  }
  await menu();
}

// ─────────────────────────── boot ───────────────────────────
(async () => {
  const arg = process.argv[2];
  if (arg === "--version" || arg === "-v") {
    console.log(VERSION);
    process.exit(0);
  }
  if (arg === "--help" || arg === "-h") {
    console.log(
      `saas v${VERSION} — SaaS Manager CLI\n\nUso: saas\nEnv: SAAS_API_BASE (padrão ${DEFAULT_BASE})\nConfig: ${CFG_PATH}\n\nMenu: Dashboard Global · Meus Produtos (CI/CD, código, .env) · Infra & Deploy\n      Engenharia de Dados · Marketing & Suporte · Configurações`,
    );
    process.exit(0);
  }
  clear();
  banner();
  if (!(await ensureAuth())) {
    rl.close();
    process.exit(1);
  }
  await menu();
})().catch((e) => {
  console.error(paint("Erro fatal: " + e.message, C.red));
  process.exit(1);
});
