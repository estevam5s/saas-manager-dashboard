import Link from "next/link";
import { notFound } from "next/navigation";

import { Activity, ArrowLeft, ArrowUpRight, CheckCircle2, Eye, FileLock2, Gauge, KeyRound, Plug, ShieldCheck, Sparkles, Star, TrendingUp } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { createAdminClient } from "@/lib/supabase/server";

import { AiPitch } from "../_components/ai-pitch";
import { ShareButton } from "../_components/share-button";
import { SiteShot } from "../_components/site-shot";

export const dynamic = "force-dynamic";

const brl = (v: number) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 }).format(v || 0);

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const admin = createAdminClient();
  const { data } = await admin.from("saas_products").select("name,description").eq("slug", slug).maybeSingle();
  return { title: data ? `${data.name} · Vitrine` : "Produto", description: data?.description ?? undefined };
}

// Verifica ao vivo se o sistema está no ar (ping com timeout).
async function checkLive(url: string | null): Promise<{ online: boolean; ms: number | null }> {
  if (!url) return { online: false, ms: null };
  const start = Date.now();
  try {
    const res = await fetch(url, { method: "GET", signal: AbortSignal.timeout(6000), redirect: "follow" });
    return { online: res.ok || res.status < 500, ms: Date.now() - start };
  } catch {
    return { online: false, ms: null };
  }
}

export default async function ProductShowcase({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const admin = createAdminClient();
  const { data: p } = await admin
    .from("saas_products")
    .select("id,slug,name,description,category,status,image_url,domain,vercel_url,repo_url,monthly_price,yearly_price,lifetime_price,clients,views,expectation_score,social")
    .eq("slug", slug)
    .maybeSingle();
  if (!p) notFound();

  // incrementa visualizações (atômico via RPC) e busca tarefas (roadmap)
  await admin.rpc("increment_saas_views", { p_slug: slug }).then(() => {}, () => {});
  const { data: tasks } = await admin
    .from("saas_tasks")
    .select("title,status,priority")
    .eq("product_id", p.id)
    .order("sort_order");

  // produtos relacionados (mesma categoria, ativos)
  const { data: relatedRaw } = await admin
    .from("saas_products")
    .select("slug,name,description,category,status,image_url,domain,vercel_url,monthly_price,social")
    .eq("status", "ativo")
    .neq("slug", slug)
    .limit(12);
  const related = ((relatedRaw ?? []) as any[])
    .filter((r) => (p.category ? r.category === p.category : true))
    .slice(0, 3);

  const url = p.vercel_url || (p.domain ? `https://${p.domain}` : null);
  const live = await checkLive(url);
  const features: string[] = Array.isArray(p.social?.features) ? p.social.features : [];
  const marketingDesc = p.social?.vitrine_description || p.description;
  const tagline = p.social?.vitrine_tagline as string | undefined;
  const priceLabel = p.social?.vitrine_price as string | undefined;
  const views = (p.views ?? 0) + 1;
  const expectation = p.expectation_score ?? 85;
  const inProduction = p.status === "ativo";
  type T = { title: string; status: string; priority: string };
  const taskList: T[] = (tasks ?? []) as T[];
  const roadmap = taskList.filter((t) => t.status !== "concluida");
  const done = taskList.filter((t) => t.status === "concluida").length;

  const metrics = [
    { icon: Eye, label: "Visualizações", value: views.toLocaleString("pt-BR"), hint: "interesse do público" },
    {
      icon: Gauge,
      label: "Atende expectativas",
      value: `${expectation}%`,
      hint: expectation >= 85 ? "excelente" : expectation >= 70 ? "muito bom" : "bom",
    },
    {
      icon: Activity,
      label: "Em produção",
      value: inProduction ? "Sim" : "Em breve",
      hint: inProduction ? "rodando para clientes" : "fase de preparação",
    },
    {
      icon: ShieldCheck,
      label: "Funcionando agora",
      value: live.online ? "Online" : url ? "Verificando" : "—",
      hint: live.ms ? `resposta em ${live.ms} ms` : "status ao vivo",
    },
  ];

  return (
    <main className="min-h-screen bg-background text-foreground">
      <div className="mx-auto max-w-5xl px-4 py-10">
        <Link href="/vitrine" className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1 text-sm">
          <ArrowLeft className="size-4" /> Voltar à vitrine
        </Link>

        <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            {p.image_url && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={p.image_url} alt="" className="size-12 rounded-xl border bg-card object-contain p-1.5" />
            )}
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-3xl font-bold tracking-tight">{p.name}</h1>
                {p.social?.vitrine_featured && (
                  <Badge className="gap-1">
                    <Star className="size-3 fill-current" /> Destaque
                  </Badge>
                )}
              </div>
              <div className="mt-1 flex items-center gap-2">
                {p.category && <Badge variant="secondary">{p.category}</Badge>}
                <span className={`inline-flex items-center gap-1 text-xs font-medium ${live.online ? "text-emerald-500" : "text-muted-foreground"}`}>
                  <span className={`size-2 rounded-full ${live.online ? "animate-pulse bg-emerald-500" : "bg-muted-foreground"}`} />
                  {live.online ? "Sistema no ar" : "Status indisponível"}
                </span>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <ShareButton name={p.name} slug={p.slug} />
            {url && (
              <Button asChild size="lg">
                <a href={url} target="_blank" rel="noopener noreferrer">
                  Acessar demonstração <ArrowUpRight className="size-4" />
                </a>
              </Button>
            )}
          </div>
        </div>

        {tagline && <p className="text-primary mt-4 text-lg font-medium">{tagline}</p>}
        <p className="text-muted-foreground mt-3 max-w-3xl text-lg">{marketingDesc}</p>

        {/* MÉTRICAS */}
        <div className="mt-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {metrics.map((m) => (
            <div key={m.label} className="rounded-2xl border bg-card p-4">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-muted-foreground text-xs">{m.label}</span>
                <m.icon className="text-primary size-4" />
              </div>
              <div className="text-2xl font-bold">{m.value}</div>
              <div className="text-muted-foreground text-[11px]">{m.hint}</div>
            </div>
          ))}
        </div>

        {url && (
          <div className="mt-8 overflow-hidden rounded-2xl border shadow-lg shadow-primary/5">
            <SiteShot url={url} name={p.name} shot={p.social?.shot_url} logo={p.image_url} v={p.social?.shot_v} className="bg-muted aspect-[16/10] w-full object-cover object-top" />
          </div>
        )}

        {/* ANÁLISE POR IA */}
        <AiPitch slug={p.slug} name={p.name} />

        <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-3">
          {features.length > 0 && (
            <div className="lg:col-span-2">
              <h2 className="mb-4 text-xl font-semibold">Funcionalidades</h2>
              <div className="grid gap-2 sm:grid-cols-2">
                {features.map((f) => (
                  <div key={f} className="flex items-center gap-2 rounded-lg border bg-card p-3 text-sm">
                    <CheckCircle2 className="text-primary size-4 shrink-0" /> {f}
                  </div>
                ))}
              </div>

              {/* roadmap / evolução ativa — sinal de produto vivo */}
              {(roadmap.length > 0 || done > 0) && (
                <div className="mt-6">
                  <h2 className="mb-3 flex items-center gap-2 text-xl font-semibold">
                    <TrendingUp className="text-primary size-5" /> Em evolução constante
                  </h2>
                  <p className="text-muted-foreground mb-3 text-sm">
                    {done > 0 && `${done} melhoria(s) já entregue(s). `}
                    Próximos passos no roadmap:
                  </p>
                  <div className="flex flex-col gap-2">
                    {roadmap.slice(0, 5).map((t) => (
                      <div key={t.title} className="flex items-center gap-2 rounded-lg border bg-card p-2.5 text-sm">
                        <span className={`size-1.5 rounded-full ${t.priority === "alta" ? "bg-red-500" : t.priority === "media" ? "bg-amber-500" : "bg-muted-foreground"}`} />
                        {t.title}
                        <Badge variant="outline" className="ml-auto text-[10px]">
                          {t.status === "em_andamento" ? "em andamento" : "planejado"}
                        </Badge>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          <div className={features.length > 0 ? "" : "lg:col-span-3"}>
            <h2 className="mb-4 text-xl font-semibold">Planos</h2>
            <div className="flex flex-col gap-3 rounded-2xl border bg-card p-6">
              {priceLabel && <div className="text-primary text-center text-sm font-semibold">{priceLabel}</div>}
              <div className="flex items-end justify-between">
                <span className="text-muted-foreground text-sm">Mensal</span>
                <span className="text-2xl font-bold">{Number(p.monthly_price) > 0 ? brl(Number(p.monthly_price)) : "Grátis"}</span>
              </div>
              {Number(p.yearly_price) > 0 && (
                <div className="flex items-end justify-between border-t pt-3">
                  <span className="text-muted-foreground text-sm">Anual</span>
                  <span className="font-semibold">{brl(Number(p.yearly_price))}</span>
                </div>
              )}
              {Number(p.lifetime_price) > 0 && (
                <div className="flex items-end justify-between border-t pt-3">
                  <span className="text-muted-foreground text-sm">Vitalício</span>
                  <span className="font-semibold">{brl(Number(p.lifetime_price))}</span>
                </div>
              )}
              {url && (
                <Button asChild className="mt-2 w-full">
                  <a href={url} target="_blank" rel="noopener noreferrer">
                    Começar agora <Sparkles className="size-4" />
                  </a>
                </Button>
              )}
              <p className="text-muted-foreground text-center text-[11px]">
                {p.clients ? `${Number(p.clients).toLocaleString("pt-BR")} clientes ativos · ` : ""}
                pagamento seguro via Stripe
              </p>
            </div>
          </div>
        </div>

        {/* CONFIANÇA / SEGURANÇA */}
        <div className="mt-12 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { icon: ShieldCheck, title: "Segurança", desc: "Criptografia e boas práticas de proteção de dados." },
            { icon: FileLock2, title: "LGPD", desc: "Tratamento de dados em conformidade com a LGPD." },
            { icon: KeyRound, title: "API & Webhooks", desc: "Integre o sistema ao seu fluxo de trabalho." },
            { icon: Plug, title: "Integrações", desc: "Conecta-se a outras ferramentas do seu negócio." },
          ].map((t) => (
            <div key={t.title} className="rounded-2xl border bg-card p-4">
              <t.icon className="text-primary mb-2 size-5" />
              <div className="font-semibold">{t.title}</div>
              <p className="text-muted-foreground mt-1 text-xs">{t.desc}</p>
            </div>
          ))}
        </div>

        {/* PRODUTOS RELACIONADOS */}
        {related.length > 0 && (
          <div className="mt-12">
            <h2 className="mb-4 text-xl font-semibold">Produtos relacionados</h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              {related.map((r) => {
                const rurl = r.vercel_url || (r.domain ? `https://${r.domain}` : null);
                return (
                  <Link
                    key={r.slug}
                    href={`/vitrine/${r.slug}`}
                    className="group hover:border-primary/40 flex flex-col overflow-hidden rounded-2xl border bg-card transition-all hover:-translate-y-0.5 hover:shadow-md"
                  >
                    <div className="bg-muted relative aspect-[16/10] overflow-hidden border-b">
                      <SiteShot url={rurl} name={r.name} shot={r.social?.shot_url} logo={r.image_url} v={r.social?.shot_v} w={600} h={376} className="size-full object-cover object-top transition-transform duration-500 group-hover:scale-105" />
                    </div>
                    <div className="flex flex-1 flex-col p-4">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="truncate text-sm font-semibold">{r.name}</h3>
                        {r.category && <Badge variant="secondary" className="shrink-0 text-[10px]">{r.category}</Badge>}
                      </div>
                      <p className="text-muted-foreground mt-1 line-clamp-2 text-xs">{r.social?.vitrine_description || r.description}</p>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        )}

        {/* CTA final */}
        {url && (
          <div className="from-primary/10 mt-12 flex flex-col items-center gap-4 rounded-3xl border bg-gradient-to-br to-transparent p-10 text-center">
            <h2 className="text-2xl font-bold tracking-tight">Pronto para começar com {p.name}?</h2>
            <p className="text-muted-foreground max-w-md text-sm">Teste a demonstração ao vivo e veja como o sistema pode ajudar o seu negócio.</p>
            <Button asChild size="lg">
              <a href={url} target="_blank" rel="noopener noreferrer">
                Começar gratuitamente <Sparkles className="size-4" />
              </a>
            </Button>
          </div>
        )}
      </div>
    </main>
  );
}
