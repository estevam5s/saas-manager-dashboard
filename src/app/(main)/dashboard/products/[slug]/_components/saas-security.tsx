import {
  ShieldCheck, ShieldAlert, ShieldQuestion, CheckCircle2, AlertTriangle,
  XCircle, Lock, Database, Webhook, KeyRound, FileCode2, Package, Globe,
  FileText, Gauge, Search, Zap, Clock, HardDrive,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

type Finding = { sev: string; title: string; owasp?: string; status: string };
type Security = {
  audited?: boolean;
  audited_at?: string;
  status?: "ok" | "attention" | "critical" | "unknown";
  grade?: string;
  summary?: string;
  checks?: Record<string, string>;
  findings?: Finding[];
  residual?: string[];
  pending?: string[];
  report_found?: boolean;
};
type Seo = {
  title?: string; description?: string; og_title?: string; og_image?: string;
  canonical?: string; has_viewport?: boolean; h1_count?: number; og_present?: boolean; score?: number;
};
type Perf = {
  status?: number; ttfb_ms?: number; size_kb?: number; https?: boolean;
  hsts?: boolean; csp?: boolean; compressed?: boolean; error?: string;
};

const SEV = {
  critical: { c: "#dc2626", label: "Crítico" },
  high: { c: "#ea580c", label: "Alto" },
  medium: { c: "#ca8a04", label: "Médio" },
  low: { c: "#0284c7", label: "Baixo" },
  info: { c: "#64748b", label: "Info" },
} as Record<string, { c: string; label: string }>;

const CHECK_META: Record<string, { label: string; icon: any }> = {
  rls: { label: "RLS (Supabase)", icon: Database },
  webhook: { label: "Webhook Stripe", icon: Webhook },
  secrets: { label: "Segredos", icon: KeyRound },
  headers: { label: "Headers HTTP", icon: FileCode2 },
  deps: { label: "Dependências", icon: Package },
  ssrf: { label: "SSRF", icon: Globe },
  https: { label: "HTTPS", icon: Lock },
  hsts: { label: "HSTS", icon: ShieldCheck },
  csp: { label: "CSP", icon: FileCode2 },
  clickjacking: { label: "Clickjacking", icon: ShieldAlert },
  nosniff: { label: "X-Content-Type", icon: FileCode2 },
  referrer: { label: "Referrer-Policy", icon: Globe },
  permissions: { label: "Permissions-Policy", icon: ShieldCheck },
  cookies: { label: "Cookies seguros", icon: KeyRound },
};

function StatusHeader({ s }: { s: Security }) {
  if (!s.audited) {
    return (
      <div className="flex items-center gap-3">
        <ShieldQuestion className="size-8 text-muted-foreground" />
        <div>
          <p className="font-semibold">Não auditado</p>
          <p className="text-muted-foreground text-xs">Rode o pentest defensivo (skill /saas-security-pentest) para avaliar este SaaS.</p>
        </div>
      </div>
    );
  }
  const map = {
    ok: { icon: ShieldCheck, c: "#16a34a", label: "Seguro" },
    attention: { icon: ShieldAlert, c: "#ca8a04", label: "Atenção" },
    critical: { icon: ShieldAlert, c: "#dc2626", label: "Crítico" },
    unknown: { icon: ShieldQuestion, c: "#64748b", label: "Desconhecido" },
  } as const;
  const cfg = map[s.status ?? "unknown"];
  const Icon = cfg.icon;
  return (
    <div className="flex items-center gap-3">
      <Icon className="size-8" style={{ color: cfg.c }} />
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <p className="font-semibold" style={{ color: cfg.c }}>{cfg.label}</p>
          {s.grade && (
            <span className="grid size-6 place-items-center rounded-md text-xs font-bold text-white" style={{ background: cfg.c }}>{s.grade}</span>
          )}
          {s.report_found && (
            <Badge variant="secondary" className="gap-1 text-[10px]"><FileText className="size-3" /> SECURITY-REPORT.md</Badge>
          )}
          {s.audited_at && <span className="text-muted-foreground text-xs">auditado em {new Date(s.audited_at).toLocaleDateString("pt-BR")}</span>}
        </div>
        {s.summary && <p className="text-muted-foreground mt-0.5 text-xs">{s.summary}</p>}
      </div>
    </div>
  );
}

function scoreColor(n: number) {
  return n >= 90 ? "#16a34a" : n >= 70 ? "#65a30d" : n >= 50 ? "#ca8a04" : n >= 30 ? "#ea580c" : "#dc2626";
}

export function SaasSeoPerf({ seo, performance }: { seo?: Seo; performance?: Perf }) {
  if (!seo && !performance) return null;
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      {/* SEO */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><Search className="size-4" /> SEO</CardTitle>
          <CardDescription>Meta tags e sinais de indexação (ao vivo)</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          {seo ? (
            <>
              {typeof seo.score === "number" && (
                <div className="flex items-center gap-3">
                  <div className="grid size-14 place-items-center rounded-full text-lg font-bold text-white" style={{ background: scoreColor(seo.score) }}>{seo.score}</div>
                  <div className="text-sm">
                    <p className="font-medium">Score SEO</p>
                    <p className="text-muted-foreground text-xs">title, description, viewport, OG, H1, canonical</p>
                  </div>
                </div>
              )}
              <div className="flex flex-col gap-1.5 text-sm">
                {seo.title && <div><span className="text-muted-foreground text-xs">Título</span><p className="line-clamp-2">{seo.title}</p></div>}
                {seo.description && <div><span className="text-muted-foreground text-xs">Descrição</span><p className="text-muted-foreground line-clamp-2 text-xs">{seo.description}</p></div>}
                <div className="mt-1 flex flex-wrap gap-1.5">
                  <SeoFlag ok={!!seo.title} label="Title" />
                  <SeoFlag ok={!!seo.description} label="Description" />
                  <SeoFlag ok={!!seo.has_viewport} label="Viewport" />
                  <SeoFlag ok={!!seo.og_present} label="Open Graph" />
                  <SeoFlag ok={seo.h1_count === 1} label={`H1 (${seo.h1_count ?? 0})`} />
                  <SeoFlag ok={!!seo.canonical} label="Canonical" />
                </div>
              </div>
            </>
          ) : (
            <p className="text-muted-foreground text-sm">Sem dados de SEO.</p>
          )}
        </CardContent>
      </Card>

      {/* Desempenho */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><Gauge className="size-4" /> Desempenho</CardTitle>
          <CardDescription>Resposta e otimização (medição ao vivo)</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          {performance && !performance.error ? (
            <>
              <div className="grid grid-cols-3 gap-2 text-center">
                <Metric icon={Clock} label="Resposta" value={performance.ttfb_ms != null ? `${performance.ttfb_ms}ms` : "—"}
                  color={performance.ttfb_ms == null ? "#64748b" : performance.ttfb_ms < 800 ? "#16a34a" : performance.ttfb_ms < 2000 ? "#ca8a04" : "#dc2626"} />
                <Metric icon={HardDrive} label="Tamanho" value={performance.size_kb != null ? `${performance.size_kb}KB` : "—"}
                  color={performance.size_kb == null ? "#64748b" : performance.size_kb < 200 ? "#16a34a" : performance.size_kb < 600 ? "#ca8a04" : "#dc2626"} />
                <Metric icon={Zap} label="HTTP" value={String(performance.status ?? "—")}
                  color={performance.status === 200 ? "#16a34a" : "#ca8a04"} />
              </div>
              <div className="flex flex-wrap gap-1.5">
                <SeoFlag ok={!!performance.https} label="HTTPS" />
                <SeoFlag ok={!!performance.hsts} label="HSTS" />
                <SeoFlag ok={!!performance.csp} label="CSP" />
                <SeoFlag ok={!!performance.compressed} label="Compressão" />
              </div>
            </>
          ) : (
            <p className="text-muted-foreground text-sm">{performance?.error ? `Indisponível: ${performance.error}` : "Sem dados de desempenho."}</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function SeoFlag({ ok, label }: { ok: boolean; label: string }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px]" style={{ color: ok ? "#16a34a" : "#94a3b8" }}>
      {ok ? <CheckCircle2 className="size-3" /> : <XCircle className="size-3" />} {label}
    </span>
  );
}

function Metric({ icon: Icon, label, value, color }: { icon: any; label: string; value: string; color: string }) {
  return (
    <div className="rounded-md border p-2">
      <Icon className="mx-auto size-4" style={{ color }} />
      <p className="mt-1 text-sm font-bold" style={{ color }}>{value}</p>
      <p className="text-muted-foreground text-[10px]">{label}</p>
    </div>
  );
}

export function SaasSecurity({ security }: { security?: Security }) {
  const s = security ?? { audited: false, status: "unknown" };
  const checks = s.checks ?? {};
  const findings = s.findings ?? [];
  const openFindings = findings.filter((f) => f.status !== "fixed");
  const fixedFindings = findings.filter((f) => f.status === "fixed");

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Lock className="size-4" /> Segurança & Vulnerabilidades
        </CardTitle>
        <CardDescription>Status do pentest defensivo (OWASP Top 10) deste SaaS</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-5">
        <StatusHeader s={s} />

        {s.audited && (
          <>
            {/* grade de checagens */}
            {Object.keys(checks).length > 0 && (
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {Object.entries(checks).map(([k, v]) => {
                  const meta = CHECK_META[k] ?? { label: k, icon: CheckCircle2 };
                  const Icon = meta.icon;
                  const ok = v === "ok";
                  const na = v === "n/a";
                  const color = ok ? "#16a34a" : na ? "#94a3b8" : v === "attention" ? "#ca8a04" : "#dc2626";
                  return (
                    <div key={k} className="flex items-center gap-2 rounded-md border p-2 text-sm">
                      <Icon className="size-4 shrink-0" style={{ color }} />
                      <span className="flex-1">{meta.label}</span>
                      {ok ? <CheckCircle2 className="size-4" style={{ color }} /> : na ? <span className="text-muted-foreground text-xs">n/a</span> : <AlertTriangle className="size-4" style={{ color }} />}
                    </div>
                  );
                })}
              </div>
            )}

            {/* findings */}
            {findings.length > 0 && (
              <div>
                <p className="mb-2 text-sm font-medium">
                  Findings ({fixedFindings.length} corrigidos{openFindings.length ? `, ${openFindings.length} em aberto` : ""})
                </p>
                <div className="flex flex-col gap-1.5">
                  {findings.map((f, i) => {
                    const sev = SEV[f.sev] ?? SEV.info;
                    const fixed = f.status === "fixed";
                    return (
                      <div key={i} className="flex items-start gap-2 rounded-md border p-2 text-sm">
                        {fixed ? <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-green-600" /> : <XCircle className="mt-0.5 size-4 shrink-0 text-red-600" />}
                        <div className="min-w-0 flex-1">
                          <span>{f.title}</span>
                          <div className="mt-1 flex flex-wrap items-center gap-1">
                            <Badge variant="outline" className="text-[10px]" style={{ borderColor: sev.c, color: sev.c }}>{sev.label}</Badge>
                            {f.owasp && <Badge variant="secondary" className="text-[10px]">{f.owasp}</Badge>}
                            <Badge variant={fixed ? "default" : "destructive"} className="text-[10px]">{fixed ? "corrigido" : "em aberto"}</Badge>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* residual */}
            {!!s.residual?.length && (
              <div>
                <p className="mb-1 text-sm font-medium">Residual (aceito)</p>
                <ul className="text-muted-foreground list-disc pl-5 text-xs">
                  {s.residual.map((r, i) => <li key={i}>{r}</li>)}
                </ul>
              </div>
            )}

            {/* ações pendentes do usuário */}
            {!!s.pending?.length && (
              <div className="rounded-md border border-amber-500/40 bg-amber-500/10 p-3">
                <p className="mb-1 flex items-center gap-1.5 text-sm font-medium text-amber-700 dark:text-amber-400">
                  <AlertTriangle className="size-4" /> Ações pendentes (suas)
                </p>
                <ul className="list-disc pl-5 text-xs text-amber-700 dark:text-amber-400">
                  {s.pending.map((p, i) => <li key={i}>{p}</li>)}
                </ul>
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}
