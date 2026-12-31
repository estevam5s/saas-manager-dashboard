import Link from "next/link";

import { ArrowLeft, ArrowUpRight, CheckCircle2, Database, GitBranch, Users } from "lucide-react";
import Stripe from "stripe";

import { Bloco, Grade, Numero, Topo } from "@/components/bento";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { abrir } from "@/lib/cifra-cofre";
import { dataBR, n0, n1 } from "@/lib/formatos";
import { getSaasMetricsBySlug } from "@/lib/saas-metrics-server";
import { createClient } from "@/lib/supabase/server";

import { RealtimeMonitor } from "./_components/realtime-monitor";
import { SaasAccessForm } from "./_components/saas-access";
import { SaasEnvTasks } from "./_components/saas-env-tasks";
import { SaasGithubLink } from "./_components/saas-github-link";
import { SaasSecurity, SaasSeoPerf } from "./_components/saas-security";
import { SecurityAuditButton } from "./_components/security-audit-button";
import { SupabaseStorage } from "./_components/supabase-storage";

const brl = (v: number) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(v || 0);
const mb = (bytes: number) => `${(bytes / 1024 / 1024).toFixed(1)} MB`;
const FREE_LIMIT = 500 * 1024 * 1024; // 500MB tier free Supabase

type StripeStats = {
  active: number;
  trialing: number;
  canceled: number;
  pastDue: number;
  mrr: number;
  customers: { email: string; plan: string; status: string; since: string }[];
  error?: string;
};

// Busca dados ao vivo da Stripe para o produto (assinaturas com metadata.app = slug).
async function fetchStripeStats(slug: string): Promise<StripeStats | null> {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) return null;
  const stripe = new Stripe(key, { apiVersion: "2024-06-20" as any });
  const out: StripeStats = { active: 0, trialing: 0, canceled: 0, pastDue: 0, mrr: 0, customers: [] };
  try {
    const monthly = (sub: Stripe.Subscription) => {
      const item = sub.items.data[0];
      const amt = (item?.price?.unit_amount ?? 0) / 100;
      const interval = item?.price?.recurring?.interval;
      return interval === "year" ? amt / 12 : amt;
    };
    const res = await stripe.subscriptions.search({
      query: `metadata['app']:'${slug}'`,
      limit: 100,
      expand: ["data.customer"],
    });
    for (const sub of res.data) {
      if (sub.status === "active") out.active++;
      else if (sub.status === "trialing") out.trialing++;
      else if (sub.status === "canceled") out.canceled++;
      else if (sub.status === "past_due") out.pastDue++;
      if (sub.status === "active" || sub.status === "trialing") out.mrr += monthly(sub);
      const cust = sub.customer as Stripe.Customer;
      if (out.customers.length < 25) {
        out.customers.push({
          email: (typeof cust === "object" && cust?.email) || sub.metadata?.user_id || "sem dado",
          plan: sub.metadata?.plan_slug || sub.items.data[0]?.price?.nickname || "sem dado",
          status: sub.status,
          since: new Date(sub.created * 1000).toLocaleDateString("pt-BR"),
        });
      }
    }
    return out;
  } catch (e: any) {
    return { ...out, error: e.message };
  }
}

async function fetchStorage(ref?: string, token?: string) {
  if (!ref || !token) return null;
  try {
    const res = await fetch(`https://api.supabase.com/v1/projects/${ref}/database/query`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        query:
          "select pg_database_size(current_database()) as size, (select count(*) from information_schema.tables where table_schema='public') as tables",
      }),
      cache: "no-store",
    });
    if (!res.ok) return { error: `HTTP ${res.status}` };
    const rows = await res.json();
    return rows?.[0] ?? null;
  } catch (e: any) {
    return { error: e.message };
  }
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const supabase = await createClient();
  const { data: product } = await supabase.from("saas_products").select("*").eq("slug", slug).maybeSingle();
  if (!product) {
    return <div className="p-6">Produto não encontrado.</div>;
  }
  const { data: envRows } = await supabase.from("saas_env_vars").select("key,value").eq("product_id", product.id);
  const env: Record<string, string> = Object.fromEntries(
    abrir(envRows as { key: string; value: string | null }[] | null).map((e) => [e.key, e.value ?? ""]),
  );

  // Resiliência: uma falha da Stripe/Supabase (chave revogada, timeout, rate-limit) não deve
  // derrubar o render inteiro do Server Component → cada chamada é isolada.
  const [storage, sm] = await Promise.all([
    fetchStorage(product.supabase_ref, env.SUPABASE_MGMT_TOKEN).catch(() => null),
    getSaasMetricsBySlug(product.slug).catch(() => null),
  ]);
  const m = sm?.metrics;
  // adapta para o shape usado no template (usa a CHAVE do próprio produto + filtro por app)
  const stripeStats = m
    ? {
        active: m.active,
        trialing: m.trialing,
        pastDue: m.pastDue,
        canceled: m.canceled,
        mrr: m.mrr,
        arr: m.arr,
        arpu: m.arpu,
        ltv: m.ltv,
        byPlan: m.byPlan,
        customers: m.recent,
        error: m.error,
      }
    : null;
  const usedPct = storage?.size ? Math.min(100, (Number(storage.size) / FREE_LIMIT) * 100) : 0;

  const url = product.vercel_url || (product.domain ? `https://${product.domain}` : null);
  const portal = product.social?.portal ?? {};
  const features: string[] = Array.isArray(product.social?.features) ? product.social.features : [];

  return (
    <div className="@container/main flex flex-col gap-3">
      <Topo titulo={product.name} texto={product.description}>
        <Button asChild variant="outline">
          <Link href="/dashboard/products">
            <ArrowLeft className="size-4" /> Produtos
          </Link>
        </Button>
        {url && (
          <Button asChild>
            <a href={url} target="_blank" rel="noopener noreferrer">
              Abrir o site <ArrowUpRight className="size-4" />
            </a>
          </Button>
        )}
      </Topo>

      <Grade>
        <Numero
          tom={portal.online === false ? "escuro" : "cor"}
          rotulo="Agora"
          valor={portal.online == null ? "sem medida" : portal.online ? "no ar" : "fora do ar"}
          nota={portal.up30 != null ? `${n1(portal.up30)}% nos últimos 30 dias` : "Medido pelo Portal"}
        />
        <Numero
          rotulo="Receita por mês"
          valor={Number(product.monthly_revenue || 0)}
          formato="brl"
          nota={`${n0(product.clients || 0)} assinantes`}
        />
        <Bloco
          titulo={product.domain || (url ? new URL(url).hostname : "Sem endereço")}
          className="sm:col-span-2 lg:row-span-2"
        >
          {url ? (
            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Abrir ${product.name}`}
              className="block overflow-hidden rounded-2xl border"
            >
              {/* biome-ignore lint/performance/noImgElement: captura já no tamanho certo */}
              <img
                src={
                  product.social?.shot_url ||
                  `https://s.wordpress.com/mshots/v1/${encodeURIComponent(url)}?w=1280&h=800`
                }
                alt={`Tela inicial de ${product.name}`}
                loading="lazy"
                className="aspect-[16/10] w-full object-cover object-top transition-transform duration-500 hover:scale-[1.02] motion-reduce:transform-none"
              />
            </a>
          ) : (
            <p className="text-muted-foreground text-sm">Cadastre o endereço para ver a prévia.</p>
          )}
        </Bloco>
        <Numero
          rotulo="Resposta"
          valor={portal.ms != null ? `${n0(portal.ms)} ms` : "sem medida"}
          nota="Última verificação"
        />
        <Numero
          rotulo="Auditoria"
          valor={product.social?.security?.audited ? `nota ${product.social.security.grade}` : "falta"}
          nota={
            product.social?.security?.audited_at
              ? `Feita em ${dataBR(product.social.security.audited_at)}`
              : "Rode em Segurança, abaixo"
          }
        />
      </Grade>

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
        {/* Storage Supabase */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="https://cdn.simpleicons.org/supabase/3FCF8E" alt="" className="size-5" />
              Supabase
            </CardTitle>
            <CardDescription>{product.supabase_ref ?? "sem projeto vinculado"}</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            {storage && !storage.error ? (
              <SupabaseStorage
                sizeBytes={Number(storage.size)}
                tables={Number(storage.tables)}
                projectRef={product.supabase_ref}
              />
            ) : product.social?.supabase?.size_bytes != null ? (
              <SupabaseStorage
                sizeBytes={Number(product.social.supabase.size_bytes)}
                tables={Number(product.social.supabase.tables ?? 0)}
                projectRef={product.supabase_ref}
              />
            ) : product.supabase_ref ? (
              <>
                <Row label="Projeto (ref)" value={product.supabase_ref} />
                <Row
                  label="URL"
                  value={
                    product.supabase_url
                      ? new URL(product.supabase_url).hostname
                      : `${product.supabase_ref}.supabase.co`
                  }
                />
                <Row label="Tier" value="Gratuito, 500 MB" />
                <a
                  href={`https://supabase.com/dashboard/project/${product.supabase_ref}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary inline-flex items-center gap-1 text-sm font-medium hover:underline"
                >
                  Abrir no Supabase <ArrowUpRight className="size-4" />
                </a>
                <p className="text-muted-foreground text-xs">
                  {storage?.error
                    ? `Métricas indisponíveis: ${storage.error}.`
                    : "Adicione o token de gerenciamento abaixo para ver tabelas e armazenamento ao vivo."}
                </p>
              </>
            ) : (
              <div className="text-muted-foreground flex items-center gap-2 text-sm">
                <Database className="size-4" />
                Sem projeto Supabase vinculado.
              </div>
            )}
          </CardContent>
        </Card>

        {/* Stripe / billing */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="https://cdn.simpleicons.org/stripe/635BFF" alt="" className="size-5" />
              Assinaturas
            </CardTitle>
            <CardDescription>Preços do produto</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-2 text-sm">
            <Row label="Mensal" value={brl(Number(product.monthly_price || 0))} />
            <Row label="Anual" value={brl(Number(product.yearly_price || 0))} />
            <Row
              label="Vitalício"
              value={Number(product.lifetime_price) ? brl(Number(product.lifetime_price)) : "sem dado"}
            />
            <div className="my-1 border-t" />
            {stripeStats && !stripeStats.error ? (
              <>
                <Row label="Assinaturas ativas" value={String(stripeStats.active)} />
                <Row label="Em teste (trial)" value={String(stripeStats.trialing)} />
                <Row label="Inadimplentes" value={String(stripeStats.pastDue)} />
                <Row label="Canceladas" value={String(stripeStats.canceled)} />
                <div className="my-1 border-t" />
                <Row label="MRR (ao vivo)" value={brl(stripeStats.mrr)} />
                <Row label="ARR" value={brl(stripeStats.arr ?? 0)} />
                <Row label="ARPU" value={brl(stripeStats.arpu ?? 0)} />
                <Row label="LTV (estimado)" value={brl(stripeStats.ltv ?? 0)} />
                {!!stripeStats.byPlan?.length && (
                  <div className="mt-1 flex flex-wrap gap-1">
                    {stripeStats.byPlan.map((b: any) => (
                      <Badge key={b.plan} variant="secondary" className="text-[10px] capitalize">
                        {b.plan}: {b.count}
                      </Badge>
                    ))}
                  </div>
                )}
              </>
            ) : (
              <Row label="Clientes" value={new Intl.NumberFormat("pt-BR").format(product.clients || 0)} />
            )}
          </CardContent>
        </Card>

        {/* Infra / links */}
        <Card>
          <CardHeader>
            <CardTitle>Infraestrutura</CardTitle>
            <CardDescription>Domínio, repositório e deploy</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-2 text-sm">
            <Row label="Categoria" value={product.category ?? "sem dado"} />
            <Row label="Domínio" value={product.domain ?? "sem dado"} />
            <Row label="Renovação domínio" value={dataBR(product.domain_renewal_date)} />
            {url && (
              <a
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary inline-flex items-center gap-1 hover:underline"
              >
                <ArrowUpRight className="size-3" /> abrir site
              </a>
            )}
            {product.repo_url && (
              <a
                href={product.repo_url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary inline-flex items-center gap-1 hover:underline"
              >
                <GitBranch className="size-3" /> {product.repo_url.replace(/^https?:\/\/(www\.)?github\.com\//, "")}
              </a>
            )}
            {product.social?.local_dir && (
              <div className="mt-1 flex flex-col gap-0.5">
                <span className="text-muted-foreground text-xs">Diretório local (Mac)</span>
                <code className="bg-muted rounded px-2 py-1 text-xs break-all">{product.social.local_dir}</code>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* SEO & Desempenho */}
      <RealtimeMonitor url={url} />

      <SaasSeoPerf seo={product.social?.seo} performance={product.social?.performance} />

      {/* Segurança & vulnerabilidades */}
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="flex items-center gap-2 text-lg tracking-tight">Segurança</h2>
            <p className="text-muted-foreground text-sm">
              Verificação feita de fora: endereço seguro, cabeçalhos, cookies e chaves expostas.
            </p>
          </div>
          <SecurityAuditButton slug={product.slug} audited={product.social?.security?.audited} />
        </div>
        <SaasSecurity security={product.social?.security} />
      </div>

      {/* Funcionalidades do produto */}
      {features.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CheckCircle2 className="size-4" /> Funcionalidades
            </CardTitle>
            <CardDescription>O que este produto entrega</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {features.map((f) => (
                <div key={f} className="flex items-center gap-2 rounded-md border p-2 text-sm">
                  <CheckCircle2 className="text-primary size-4 shrink-0" /> {f}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Usuários / clientes (ao vivo da Stripe) */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="size-4" /> Usuários e assinantes
          </CardTitle>
          <CardDescription>
            {stripeStats?.error
              ? `Stripe indisponível: ${stripeStats.error}`
              : stripeStats
                ? `${stripeStats.customers.length} assinante(s) recente(s) na Stripe`
                : "Configure a chave da Stripe para listar assinantes."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {stripeStats && !stripeStats.error && stripeStats.customers.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Assinante</TableHead>
                  <TableHead className="w-32">Plano</TableHead>
                  <TableHead className="w-28">Status</TableHead>
                  <TableHead className="w-28 text-right">Desde</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {stripeStats.customers.map((c, i) => (
                  <TableRow key={i}>
                    <TableCell className="font-medium">{c.email}</TableCell>
                    <TableCell className="capitalize">{c.plan}</TableCell>
                    <TableCell>
                      <Badge
                        variant={c.status === "active" ? "default" : c.status === "trialing" ? "secondary" : "outline"}
                      >
                        {c.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground text-right">{c.since}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <p className="text-muted-foreground text-sm">Nenhum assinante encontrado para este produto ainda.</p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Acessos e variáveis</CardTitle>
          <CardDescription>
            Credenciais usadas só no servidor (token Supabase para ler o storage, conta Stripe)
          </CardDescription>
        </CardHeader>
        <CardContent>
          <SaasAccessForm
            productId={product.id}
            tem={{ supabase: Boolean(env.SUPABASE_MGMT_TOKEN), stripe: Boolean(env.STRIPE_SECRET_KEY) }}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <GitBranch className="size-4" /> Repositório GitHub
          </CardTitle>
          <CardDescription>Vincule este SaaS ao seu repositório e acompanhe o código ao vivo.</CardDescription>
        </CardHeader>
        <CardContent>
          <SaasGithubLink slug={product.slug} initialRepoUrl={product.repo_url ?? null} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-start justify-between gap-3">
          <div>
            <CardTitle>Configuração (.env) e tarefas de melhoria</CardTitle>
            <CardDescription>
              Guarde o repositório, as variáveis de ambiente e o roadmap de evolução deste SaaS.
            </CardDescription>
          </div>
          <Button asChild variant="outline" size="sm">
            <a href={`/vitrine/${product.slug}`} target="_blank" rel="noopener noreferrer">
              Ver na vitrine <ArrowUpRight className="size-4" />
            </a>
          </Button>
        </CardHeader>
        <CardContent>
          {product.repo_url && (
            <div className="mb-4 flex items-center gap-2 text-sm">
              <GitBranch className="text-muted-foreground size-4" />
              <a
                href={product.repo_url}
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium hover:underline"
              >
                {product.repo_url.replace("https://github.com/", "")}
              </a>
            </div>
          )}
          <SaasEnvTasks productId={product.id} slug={product.slug} />
        </CardContent>
      </Card>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-medium">{value}</span>
    </div>
  );
}
