"use client";

import { useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Eye, EyeOff, Copy, Check, Database, CreditCard, Globe, Clock, CheckCircle2,
  AlertTriangle, Loader2, Search, KeyRound, ShieldAlert, Server, Bot, Boxes,
  ExternalLink, Lock, Unlock, RefreshCw, Cpu, Landmark, Zap, PackageSearch, ChevronDown,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";

type KV = { k: string; v: string };
type Sys = {
  id: string; slug: string; name: string; category?: string | null;
  supabase_ref?: string | null; repo_url?: string | null; stripe_account?: string | null; vercel_url?: string | null;
  creds: { supabase: KV[]; stripe: KV[]; oauth: KV[]; turnstile: KV[] };
  hasToken: boolean;
};
type InfraRow = {
  category: string; service: string; label: string; value: string;
  kind: "secret" | "info" | "url"; url: string | null; sort: number;
};
type CronResult = {
  hasToken?: boolean; jobs?: any[]; count?: number; active?: number;
  ok?: boolean; note?: string; error?: string;
};
type StripeProduct = { id: string; name: string; prices: { id: string; label: string; nickname?: string | null }[] };
type StripeResult = {
  hasKey?: boolean; livemode?: boolean; count?: number; priceCount?: number;
  products?: StripeProduct[]; note?: string; error?: string;
};

const LABEL: Record<string, string> = {
  SUPABASE_URL: "URL", SUPABASE_ANON_KEY: "Anon key", SUPABASE_SERVICE_ROLE_KEY: "Service role",
  SUPABASE_SERVICE_ROLE: "Service role", SUPABASE_ACCESS_TOKEN: "Token (sbp_)", SUPABASE_MGMT_TOKEN: "Token (sbp_)",
  SUPABASE_LOGIN: "Login", SUPABASE_PASSWORD: "Senha", SUPABASE_REF: "Ref",
  STRIPE_SECRET_KEY: "Secret (sk)", STRIPE_PUBLISHABLE_KEY: "Publishable (pk)",
  STRIPE_RESTRICTED_KEY: "Restricted (rk)", STRIPE_WEBHOOK_SECRET: "Webhook (whsec)",
  GOOGLE_CLIENT_ID: "Google · Client ID", GOOGLE_CLIENT_SECRET: "Google · Secret",
  GITHUB_CLIENT_ID: "GitHub · Client ID", GITHUB_CLIENT_SECRET: "GitHub · Secret",
  FACEBOOK_CLIENT_ID: "Facebook · Client ID", FACEBOOK_CLIENT_SECRET: "Facebook · Secret",
  MICROSOFT_CLIENT_ID: "Microsoft · Client ID", MICROSOFT_CLIENT_SECRET: "Microsoft · Secret",
  TURNSTILE_SITE_KEY: "Site Key (pública)", TURNSTILE_SECRET_KEY: "Secret Key",
};
const keyLabel = (k: string) => {
  const s = k.replace(/^NEXT_PUBLIC_|^VITE_|^REACT_APP_/, "");
  return LABEL[s] ?? s;
};

// Provedores OAuth — cada um com suas chaves (Client ID + Secret), para exibir
// as credenciais SEPARADAS por provedor no cofre.
const OAUTH_PROVIDERS: { name: string; color: string; idKeys: string[]; secretKeys: string[] }[] = [
  { name: "Google", color: "#4285F4", idKeys: ["GOOGLE_CLIENT_ID", "NEXT_PUBLIC_GOOGLE_CLIENT_ID"], secretKeys: ["GOOGLE_CLIENT_SECRET"] },
  { name: "GitHub", color: "#8b98a9", idKeys: ["GITHUB_CLIENT_ID", "NEXT_PUBLIC_GITHUB_CLIENT_ID"], secretKeys: ["GITHUB_CLIENT_SECRET"] },
  { name: "Facebook", color: "#1877F2", idKeys: ["FACEBOOK_CLIENT_ID", "NEXT_PUBLIC_FACEBOOK_CLIENT_ID"], secretKeys: ["FACEBOOK_CLIENT_SECRET", "FACEBOOK_APP_SECRET"] },
  { name: "Microsoft", color: "#00A4EF", idKeys: ["MICROSOFT_CLIENT_ID", "AZURE_CLIENT_ID"], secretKeys: ["MICROSOFT_CLIENT_SECRET", "AZURE_CLIENT_SECRET"] },
];

function Secret({ label, value, revealAll }: { label: string; value: string; revealAll: boolean }) {
  const [show, setShow] = useState(false);
  const [copied, setCopied] = useState(false);
  const visible = show || revealAll;
  const masked = value.length > 14 ? `${value.slice(0, 6)}…${value.slice(-4)}` : "••••••";
  const copy = async () => {
    await navigator.clipboard.writeText(value);
    setCopied(true);
    setTimeout(() => setCopied(false), 1400);
  };
  return (
    <div className="group/secret flex items-center justify-between gap-2 border-b py-1.5 text-xs last:border-0">
      <span className="text-muted-foreground shrink-0">{label}</span>
      <span className="flex min-w-0 items-center gap-1.5">
        <code className={cn("truncate font-mono transition-colors", !visible && "text-muted-foreground")}>{visible ? value : masked}</code>
        <button onClick={() => setShow((s) => !s)} className="text-muted-foreground hover:text-foreground shrink-0 opacity-60 transition-opacity group-hover/secret:opacity-100" title={visible ? "ocultar" : "revelar"}>
          {visible ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
        </button>
        <button onClick={copy} className="text-muted-foreground hover:text-foreground shrink-0 opacity-60 transition-opacity group-hover/secret:opacity-100" title="copiar">
          <AnimatePresence mode="wait" initial={false}>
            {copied ? (
              <motion.span key="ok" initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.5, opacity: 0 }}>
                <Check className="size-3.5 text-emerald-500" />
              </motion.span>
            ) : (
              <motion.span key="copy" initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.5, opacity: 0 }}>
                <Copy className="size-3.5" />
              </motion.span>
            )}
          </AnimatePresence>
        </button>
      </span>
    </div>
  );
}

function CronBadge({ data, loading, onCheck, hasRef }: { data: CronResult | null; loading: boolean; onCheck: () => void; hasRef: boolean }) {
  if (!hasRef) return <span className="text-muted-foreground text-xs">sem Supabase</span>;
  if (loading) return <span className="text-muted-foreground inline-flex items-center gap-1 text-xs"><Loader2 className="size-3.5 animate-spin" /> checando…</span>;
  if (!data) return (
    <Button size="sm" variant="outline" className="h-7 text-xs" onClick={onCheck}>
      <Clock className="mr-1 size-3.5" /> Verificar crons
    </Button>
  );
  if (data.error || data.hasToken === false) {
    return (
      <button onClick={onCheck} className="inline-flex items-center gap-1 text-xs text-amber-600 hover:underline" title="tentar de novo">
        <AlertTriangle className="size-3.5" /> {data.note || data.error || "sem token"}
      </button>
    );
  }
  if (data.note) {
    return <span className="text-muted-foreground inline-flex items-center gap-1 text-xs" title={data.note}><Clock className="size-3.5" /> sem pg_cron</span>;
  }
  const ok = data.ok;
  return (
    <button
      onClick={onCheck}
      className={cn("inline-flex items-center gap-1 text-xs", ok ? "text-emerald-600" : "text-amber-600")}
      title={(data.jobs || []).map((j: any) => `${j.jobname} · ${j.schedule}${j.active ? "" : " (inativa)"}`).join("\n") || "clique p/ atualizar"}
    >
      {ok ? <CheckCircle2 className="size-3.5" /> : <AlertTriangle className="size-3.5" />}
      {data.active}/{data.count} crons {ok ? "ok" : "ativas"}
    </button>
  );
}

function StripeProducts({ data, loading, onCheck }: { data: StripeResult | null; loading: boolean; onCheck: () => void }) {
  const [open, setOpen] = useState(false);
  if (loading) return <span className="text-muted-foreground inline-flex items-center gap-1 text-xs"><Loader2 className="size-3.5 animate-spin" /> consultando Stripe…</span>;
  if (!data) return (
    <Button size="sm" variant="outline" className="h-6 px-2 text-[11px]" onClick={onCheck}>
      <PackageSearch className="mr-1 size-3" /> Verificar produtos
    </Button>
  );
  if (data.error || data.hasKey === false) {
    return (
      <button onClick={onCheck} className="inline-flex items-center gap-1 text-xs text-amber-600 hover:underline" title="tentar de novo">
        <AlertTriangle className="size-3.5" /> {data.note || data.error}
      </button>
    );
  }
  const n = data.count ?? 0;
  return (
    <div className="flex min-w-0 flex-col items-start gap-1">
      <button
        onClick={() => setOpen((o) => !o)}
        className={cn("inline-flex items-center gap-1 text-xs", n > 0 ? "text-emerald-600" : "text-amber-600")}
        title={n > 0 ? "ver produtos e valores" : "nenhum produto ativo nesta conta"}
      >
        {n > 0 ? <CheckCircle2 className="size-3.5" /> : <AlertTriangle className="size-3.5" />}
        {n} produto{n === 1 ? "" : "s"} · {data.priceCount ?? 0} preço{(data.priceCount ?? 0) === 1 ? "" : "s"}
        {n > 0 && <ChevronDown className={cn("size-3 transition-transform", open && "rotate-180")} />}
      </button>
      <AnimatePresence>
        {open && n > 0 && (
          <motion.ul
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
            className="bg-muted/40 w-full overflow-hidden rounded-md border px-2 py-1 text-left"
          >
            {(data.products ?? []).map((p) => (
              <li key={p.id} className="flex items-baseline justify-between gap-2 border-b py-1 text-[11px] last:border-0">
                <span className="min-w-0 truncate font-medium">{p.name}</span>
                <span className="text-muted-foreground shrink-0 text-right font-mono">
                  {p.prices.length ? p.prices.map((pr) => pr.label).join(" · ") : "sem preço ativo"}
                </span>
              </li>
            ))}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}

const SECTION_META = [
  { key: "supabase" as const, label: "Supabase", icon: Database, color: "text-emerald-500" },
  { key: "stripe" as const, label: "Stripe", icon: CreditCard, color: "text-violet-500" },
  { key: "oauth" as const, label: "OAuth (Google · GitHub · FB · MS)", icon: Globe, color: "text-sky-500" },
  { key: "turnstile" as const, label: "Cloudflare Turnstile (anti-bot)", icon: ShieldAlert, color: "text-orange-500" },
];

const INFRA_ICON: Record<string, any> = {
  "VPS Contabo": Server, EasyPanel: Boxes, "Serviços": Cpu, "Bots Telegram": Bot, "Supabase Central (VPS)": Database,
};

export function VaultClient({ systems, infra, stats }: { systems: Sys[]; infra: InfraRow[]; stats: { systems: number; creds: number; tokens: number; infra: number } }) {
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<string | null>(null);
  const [revealAll, setRevealAll] = useState(false);
  const [cron, setCron] = useState<Record<string, CronResult | null>>({});
  const [loading, setLoading] = useState<Record<string, boolean>>({});
  const [checkingAll, setCheckingAll] = useState(false);
  const [progress, setProgress] = useState(0);
  const [stripe, setStripe] = useState<Record<string, StripeResult | null>>({});
  const [stripeLoading, setStripeLoading] = useState<Record<string, boolean>>({});
  const [checkingAllStripe, setCheckingAllStripe] = useState(false);
  const [stripeProgress, setStripeProgress] = useState(0);

  const categories = useMemo(
    () => [...new Set(systems.map((s) => s.category).filter(Boolean))].sort() as string[],
    [systems],
  );

  const filtered = systems.filter((s) => {
    if (cat && s.category !== cat) return false;
    if (!q) return true;
    const t = q.toLowerCase();
    return s.name.toLowerCase().includes(t) || s.slug.includes(t) || (s.category ?? "").toLowerCase().includes(t) || (s.supabase_ref ?? "").includes(t);
  });

  async function checkOne(s: Sys): Promise<void> {
    if (!s.supabase_ref) return;
    setLoading((l) => ({ ...l, [s.id]: true }));
    try {
      const r = await fetch(`/api/vault/cron?ref=${s.supabase_ref}&productId=${s.id}`);
      const d = await r.json();
      setCron((c) => ({ ...c, [s.id]: d }));
    } catch {
      setCron((c) => ({ ...c, [s.id]: { error: "falha na requisição" } }));
    }
    setLoading((l) => ({ ...l, [s.id]: false }));
  }

  async function checkAll() {
    setCheckingAll(true);
    setProgress(0);
    const targets = systems.filter((s) => s.supabase_ref);
    let done = 0;
    const CONCURRENCY = 6;
    const queue = [...targets];
    await Promise.all(
      Array.from({ length: CONCURRENCY }, async () => {
        while (queue.length) {
          const s = queue.shift()!;
          await checkOne(s);
          done += 1;
          setProgress(Math.round((done / targets.length) * 100));
        }
      }),
    );
    setCheckingAll(false);
  }

  async function checkStripeOne(s: Sys): Promise<void> {
    setStripeLoading((l) => ({ ...l, [s.id]: true }));
    try {
      const r = await fetch(`/api/vault/stripe?productId=${s.id}`);
      const d = await r.json();
      setStripe((c) => ({ ...c, [s.id]: d }));
    } catch {
      setStripe((c) => ({ ...c, [s.id]: { error: "falha na requisição" } }));
    }
    setStripeLoading((l) => ({ ...l, [s.id]: false }));
  }

  async function checkAllStripe() {
    setCheckingAllStripe(true);
    setStripeProgress(0);
    const targets = systems.filter((s) => s.creds.stripe.length > 0);
    let done = 0;
    const CONCURRENCY = 6;
    const queue = [...targets];
    await Promise.all(
      Array.from({ length: CONCURRENCY }, async () => {
        while (queue.length) {
          const s = queue.shift()!;
          await checkStripeOne(s);
          done += 1;
          setStripeProgress(Math.round((done / targets.length) * 100));
        }
      }),
    );
    setCheckingAllStripe(false);
  }

  const stripeSummary = useMemo(() => {
    const vals = Object.values(stripe).filter(Boolean) as StripeResult[];
    if (!vals.length) return null;
    return {
      products: vals.reduce((a, v) => a + (v.count ?? 0), 0),
      empty: vals.filter((v) => !v.error && v.hasKey !== false && (v.count ?? 0) === 0).length,
      err: vals.filter((v) => v.error || v.hasKey === false).length,
    };
  }, [stripe]);

  const cronSummary = useMemo(() => {
    const vals = Object.values(cron).filter(Boolean) as CronResult[];
    if (!vals.length) return null;
    return {
      ok: vals.filter((v) => v.ok).length,
      warn: vals.filter((v) => !v.ok && !v.error && v.hasToken !== false).length,
      err: vals.filter((v) => v.error || v.hasToken === false).length,
    };
  }, [cron]);

  const infraByCategory = useMemo(() => {
    const map = new Map<string, Map<string, InfraRow[]>>();
    for (const r of infra) {
      if (!map.has(r.category)) map.set(r.category, new Map());
      const svc = map.get(r.category)!;
      if (!svc.has(r.service)) svc.set(r.service, []);
      svc.get(r.service)!.push(r);
    }
    return map;
  }, [infra]);

  const tiles = [
    { icon: Landmark, label: "Sistemas SaaS", value: stats.systems, hint: "produtos no gerenciador" },
    { icon: KeyRound, label: "Credenciais", value: stats.creds, hint: "chaves guardadas" },
    { icon: Zap, label: "Tokens sbp_", value: `${stats.tokens}/${stats.systems}`, hint: "prontos p/ checar crons" },
    { icon: Server, label: "Infra & VPS", value: stats.infra, hint: "itens de infraestrutura" },
  ];

  return (
    <div className="@container/main flex flex-col gap-4 md:gap-6">
      <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>
        <h1 className="flex items-center gap-2 text-2xl tracking-tight"><KeyRound className="size-6" /> Cofre de credenciais</h1>
        <p className="text-muted-foreground text-sm">
          Supabase, Stripe, OAuth e Cloudflare Turnstile de cada SaaS + toda a infraestrutura (VPS Contabo, EasyPanel, serviços, bots) e o status das cron jobs.
        </p>
      </motion.div>

      {/* stats */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {tiles.map((t, i) => (
          <motion.div key={t.label} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, delay: i * 0.06 }}>
            <Card className="relative overflow-hidden">
              <div className="from-primary/10 pointer-events-none absolute inset-0 bg-gradient-to-br to-transparent" />
              <CardContent className="flex items-center gap-3 p-4">
                <span className="bg-primary/10 text-primary flex size-10 shrink-0 items-center justify-center rounded-xl">
                  <t.icon className="size-5" />
                </span>
                <div className="min-w-0 leading-tight">
                  <p className="text-xl font-bold tracking-tight">{t.value}</p>
                  <p className="text-muted-foreground truncate text-xs">{t.label}</p>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      <Card className="border-amber-500/40 bg-amber-500/5">
        <CardContent className="flex items-center gap-3 py-3 text-sm">
          <ShieldAlert className="size-5 shrink-0 text-amber-500" />
          Área restrita ao admin. Credenciais mascaradas por padrão — nunca compartilhe esta tela.
          <Button size="sm" variant={revealAll ? "default" : "outline"} className="ml-auto h-7 shrink-0 text-xs" onClick={() => setRevealAll((r) => !r)}>
            {revealAll ? <Unlock className="mr-1 size-3.5" /> : <Lock className="mr-1 size-3.5" />}
            {revealAll ? "Ocultar tudo" : "Revelar tudo"}
          </Button>
        </CardContent>
      </Card>

      <Tabs defaultValue="saas">
        <TabsList>
          <TabsTrigger value="saas"><Landmark className="mr-1.5 size-4" /> SaaS ({systems.length})</TabsTrigger>
          <TabsTrigger value="infra"><Server className="mr-1.5 size-4" /> VPS & Infra ({infra.length})</TabsTrigger>
        </TabsList>

        {/* ── aba SaaS ── */}
        <TabsContent value="saas" className="mt-4 flex flex-col gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative max-w-sm flex-1 basis-56">
              <Search className="text-muted-foreground absolute left-3 top-1/2 size-4 -translate-y-1/2" />
              <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filtrar por nome, slug, ref…" className="pl-9" />
            </div>
            <Button size="sm" variant="outline" onClick={checkAll} disabled={checkingAll}>
              {checkingAll ? <Loader2 className="mr-1.5 size-4 animate-spin" /> : <RefreshCw className="mr-1.5 size-4" />}
              {checkingAll ? `Verificando… ${progress}%` : "Verificar todas as crons"}
            </Button>
            <Button size="sm" variant="outline" onClick={checkAllStripe} disabled={checkingAllStripe}>
              {checkingAllStripe ? <Loader2 className="mr-1.5 size-4 animate-spin" /> : <PackageSearch className="mr-1.5 size-4" />}
              {checkingAllStripe ? `Consultando… ${stripeProgress}%` : "Verificar produtos Stripe"}
            </Button>
            {cronSummary && (
              <motion.div initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} className="flex items-center gap-2 text-xs">
                <Badge variant="outline" className="border-emerald-500/40 text-emerald-600">{cronSummary.ok} ok</Badge>
                <Badge variant="outline" className="border-amber-500/40 text-amber-600">{cronSummary.warn} atenção</Badge>
                <Badge variant="outline" className="border-red-500/40 text-red-600">{cronSummary.err} erro</Badge>
              </motion.div>
            )}
            {stripeSummary && (
              <motion.div initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} className="flex items-center gap-2 text-xs">
                <Badge variant="outline" className="border-violet-500/40 text-violet-600">{stripeSummary.products} produtos Stripe</Badge>
                {stripeSummary.empty > 0 && <Badge variant="outline" className="border-amber-500/40 text-amber-600">{stripeSummary.empty} sem produtos</Badge>}
                {stripeSummary.err > 0 && <Badge variant="outline" className="border-red-500/40 text-red-600">{stripeSummary.err} erro</Badge>}
              </motion.div>
            )}
          </div>

          <div className="flex flex-wrap gap-1.5">
            <button onClick={() => setCat(null)} className={cn("rounded-full border px-2.5 py-0.5 text-xs transition-colors", !cat ? "border-primary bg-primary/10 text-primary" : "text-muted-foreground hover:text-foreground")}>
              Todas ({systems.length})
            </button>
            {categories.map((c) => (
              <button key={c} onClick={() => setCat(cat === c ? null : c)} className={cn("rounded-full border px-2.5 py-0.5 text-xs transition-colors", cat === c ? "border-primary bg-primary/10 text-primary" : "text-muted-foreground hover:text-foreground")}>
                {c}
              </button>
            ))}
          </div>

          <div className="grid gap-3 lg:grid-cols-2 2xl:grid-cols-3">
            <AnimatePresence mode="popLayout">
              {filtered.map((s, i) => (
                <motion.div
                  key={s.id}
                  layout
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.97 }}
                  transition={{ duration: 0.22, delay: Math.min(i * 0.02, 0.3) }}
                >
                  <Card className="hover:border-primary/40 h-full transition-colors">
                    <CardContent className="flex h-full flex-col gap-3 p-4">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="flex items-center gap-1.5 font-semibold">
                            {s.name}
                            {s.vercel_url && (
                              <a href={s.vercel_url} target="_blank" rel="noopener noreferrer" className="text-muted-foreground hover:text-foreground" title="abrir app">
                                <ExternalLink className="size-3.5" />
                              </a>
                            )}
                          </p>
                          <p className="text-muted-foreground truncate text-xs">
                            {s.category} · <span className="font-mono">{s.supabase_ref ?? "sem supabase"}</span>
                          </p>
                        </div>
                        <CronBadge data={cron[s.id] ?? null} loading={!!loading[s.id]} onCheck={() => checkOne(s)} hasRef={!!s.supabase_ref} />
                      </div>

                      <div className="flex flex-wrap gap-1">
                        <Badge variant={s.hasToken ? "secondary" : "outline"} className={cn("text-[10px]", s.hasToken && "text-emerald-600")}>
                          {s.hasToken ? "token sbp_ ✓" : "sem token sbp_"}
                        </Badge>
                        {s.stripe_account && <Badge variant="outline" className="text-[10px]">Stripe: {s.stripe_account}</Badge>}
                      </div>

                      {SECTION_META.map(({ key, label, icon: Icon, color }) => (
                        <div key={key}>
                          <p className="mb-1 flex items-center gap-1.5 text-xs font-semibold"><Icon className={cn("size-3.5", color)} /> {label}</p>
                          {key === "oauth" ? (
                            // OAuth: um cartão SEPARADO por provedor (Google · GitHub · Facebook · Microsoft)
                            <div className="grid gap-2 sm:grid-cols-2">
                              {OAUTH_PROVIDERS.map((prov) => {
                                const find = (keys: string[]) => s.creds.oauth.find((c) => keys.includes(c.k));
                                const id = find(prov.idKeys);
                                const secret = find(prov.secretKeys);
                                const has = !!(id || secret);
                                return (
                                  <div key={prov.name} className="rounded-lg border bg-muted/30 p-2.5" style={{ borderLeft: `3px solid ${prov.color}` }}>
                                    <p className="mb-1.5 flex items-center gap-1.5 text-xs font-bold">
                                      <span className="inline-block size-2 rounded-full" style={{ background: prov.color }} />
                                      {prov.name}
                                    </p>
                                    {has ? (
                                      <>
                                        {id && <Secret label="Client ID" value={id.v} revealAll={revealAll} />}
                                        {secret && <Secret label="Client Secret" value={secret.v} revealAll={revealAll} />}
                                      </>
                                    ) : (
                                      <p className="text-muted-foreground text-[11px]">— não configurado</p>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          ) : s.creds[key].length ? (
                            s.creds[key].map((c) => <Secret key={c.k} label={keyLabel(c.k)} value={c.v} revealAll={revealAll} />)
                          ) : (
                            <p className="text-muted-foreground text-xs">— não salvo</p>
                          )}
                          {key === "stripe" && s.creds.stripe.length > 0 && (
                            <div className="mt-1.5">
                              <StripeProducts data={stripe[s.id] ?? null} loading={!!stripeLoading[s.id]} onCheck={() => checkStripeOne(s)} />
                            </div>
                          )}
                        </div>
                      ))}
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
          {filtered.length === 0 && <p className="text-muted-foreground py-10 text-center text-sm">Nenhum SaaS encontrado para o filtro.</p>}
        </TabsContent>

        {/* ── aba VPS & Infra ── */}
        <TabsContent value="infra" className="mt-4 flex flex-col gap-4">
          {[...infraByCategory.entries()].map(([category, services], ci) => {
            const Icon = INFRA_ICON[category] ?? Server;
            return (
              <motion.div key={category} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25, delay: ci * 0.05 }}>
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="flex items-center gap-2 text-base"><Icon className="size-4" /> {category}</CardTitle>
                  </CardHeader>
                  <CardContent className="grid gap-x-8 gap-y-4 md:grid-cols-2">
                    {[...services.entries()].map(([service, rows]) => (
                      <div key={service}>
                        <p className="mb-1 text-xs font-semibold">{service}</p>
                        {rows.map((r) =>
                          r.kind === "secret" ? (
                            <Secret key={r.label} label={r.label} value={r.value} revealAll={revealAll} />
                          ) : (
                            <div key={r.label} className="flex items-center justify-between gap-2 border-b py-1.5 text-xs last:border-0">
                              <span className="text-muted-foreground shrink-0">{r.label}</span>
                              {r.kind === "url" || r.url ? (
                                <a href={r.url ?? r.value} target="_blank" rel="noopener noreferrer" className="text-primary inline-flex min-w-0 items-center gap-1 hover:underline">
                                  <span className="truncate font-mono">{r.value.replace(/^https?:\/\//, "")}</span>
                                  <ExternalLink className="size-3 shrink-0" />
                                </a>
                              ) : (
                                <span className="flex min-w-0 items-center gap-1.5">
                                  <span className="truncate text-right font-mono">{r.value}</span>
                                  <button onClick={() => navigator.clipboard.writeText(r.value)} className="text-muted-foreground hover:text-foreground shrink-0" title="copiar">
                                    <Copy className="size-3" />
                                  </button>
                                </span>
                              )}
                            </div>
                          ),
                        )}
                      </div>
                    ))}
                  </CardContent>
                </Card>
              </motion.div>
            );
          })}
        </TabsContent>
      </Tabs>

      <p className="text-muted-foreground text-xs">
        Fontes: <code>saas_env_vars</code> (sincronizado do <code>CREDENCIAIS-SAAS.md</code>) e <code>vault_infra</code> (dados da VPS). Verificação de crons via Supabase Management API com o token sbp_ de cada projeto.
      </p>
    </div>
  );
}
