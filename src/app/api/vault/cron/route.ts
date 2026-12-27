import { type NextRequest, NextResponse } from "next/server";

import { abrir } from "@/lib/cifra-cofre";
import { ehAdmin } from "@/lib/papel";
import { createAdminClient, createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

// Verifica os cron jobs (pg_cron) de um Supabase específico via Management API.
// Recebe ?ref=<supabase_ref>; usa o token sbp_ guardado em saas_env_vars do produto.

// cron_log tem duas variantes de schema no portfólio: coluna "job" (projetos
// antigos) ou "job_name" (criada pela skill /supabase-cron) → tenta as duas.
const QUERY_LOG_JOB = `select jobname, schedule, active,
  (select max(ran_at) from public.cron_log l where l.job = j.jobname) as last_run
  from cron.job j order by jobname`;
const QUERY_LOG_JOB_NAME = `select jobname, schedule, active,
  (select max(ran_at) from public.cron_log l where l.job_name = j.jobname) as last_run
  from cron.job j order by jobname`;
const QUERY_SIMPLE = `select jobname, schedule, active from cron.job order by jobname`;

async function runQuery(ref: string, token: string, query: string) {
  const r = await fetch(`https://api.supabase.com/v1/projects/${ref}/database/query`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", "User-Agent": "curl/8.7.1" },
    body: JSON.stringify({ query }),
    cache: "no-store",
  });
  const body = await r.json().catch(() => null);
  return { ok: r.ok, status: r.status, body };
}

export async function GET(req: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "não autenticado" }, { status: 401 });
  // vault é sensível → só admin
  if (!ehAdmin(user)) {
    return NextResponse.json({ error: "acesso restrito" }, { status: 403 });
  }

  const ref = req.nextUrl.searchParams.get("ref");
  const productId = req.nextUrl.searchParams.get("productId");
  if (!ref || !productId) return NextResponse.json({ error: "ref e productId obrigatórios" }, { status: 400 });

  const admin = createAdminClient();
  const { data: rows } = await admin
    .from("saas_env_vars")
    .select("key,value")
    .eq("product_id", productId)
    .in("key", ["SUPABASE_MGMT_TOKEN", "SUPABASE_ACCESS_TOKEN"]);
  const token = abrir(rows).find((r: any) => r.value)?.value;
  if (!token) return NextResponse.json({ ref, hasToken: false, jobs: [], note: "sem token sbp_ salvo p/ este SaaS" });

  try {
    let r = await runQuery(ref, token, QUERY_LOG_JOB);
    if (!r.ok && String(r.body?.message ?? "").includes("l.job does not exist")) {
      r = await runQuery(ref, token, QUERY_LOG_JOB_NAME);
    }
    if (!r.ok && String(r.body?.message ?? "").includes("cron_log")) {
      r = await runQuery(ref, token, QUERY_SIMPLE);
    }
    if (!r.ok) {
      const msg = String(r.body?.message ?? `HTTP ${r.status}`);
      if (msg.includes("cron.job") || msg.includes('schema "cron"')) {
        return NextResponse.json({
          ref,
          hasToken: true,
          jobs: [],
          count: 0,
          active: 0,
          ok: false,
          note: "pg_cron não habilitado neste projeto",
        });
      }
      if (r.status === 401) {
        return NextResponse.json({ ref, hasToken: true, jobs: [], error: "token sbp_ inválido/expirado" });
      }
      return NextResponse.json({ ref, hasToken: true, jobs: [], error: msg.slice(0, 160) });
    }
    const jobs = Array.isArray(r.body) ? r.body : [];
    const active = jobs.filter((x: any) => x.active).length;
    return NextResponse.json({
      ref,
      hasToken: true,
      jobs,
      count: jobs.length,
      active,
      ok: jobs.length > 0 && active === jobs.length,
    });
  } catch (e: any) {
    return NextResponse.json({ ref, hasToken: true, jobs: [], error: e.message });
  }
}
