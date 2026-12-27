// biome-ignore lint/correctness/noUndeclaredDependencies: "server-only" vem junto com o Next
import "server-only";

import { unstable_cache } from "next/cache";

import { ehAdmin } from "@/lib/papel";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import { diasSSL, type Estado } from "@/lib/vitrine";

type Stripe = {
  conta?: string;
  clientes?: number;
  ativas?: number;
  teste?: number;
  canceladas?: number;
  atrasadas?: number;
  mrr?: number;
  recebido?: number;
  lido_em?: string | null;
};
export type SistemaPainel = {
  slug: string;
  nome: string;
  area: string;
  host: string;
  icone: string | null;
  estado: Partial<Estado>;
  stripe: Stripe | null;
  planos: { nome: string; mensal?: number; anual?: number; vitalicio?: number }[];
  nota: string | null;
  auditado: string | null;
  sslDias: number | null;
};
export type Alerta = { id: string; tom: "ruim" | "atencao"; titulo: string; detalhe: string; href: string };
export type Painel = {
  nome: string;
  admin: boolean;
  sistemas: SistemaPainel[];
  /** Visitas por dia, da mais antiga para hoje (180 dias, fuso de São Paulo). */
  visitas: { dia: string; n: number }[];
  totais: {
    mrr: number;
    arr: number;
    ativas: number;
    teste: number;
    canceladas: number;
    atrasadas: number;
    cadastrados: number;
    recebido: number;
    pagantes: number;
  };
  alertas: Alerta[];
  lidoEm: string | null;
};

const DIAS = 180;
const diaSP = (d: Date) => d.toLocaleDateString("sv-SE", { timeZone: "America/Sao_Paulo" });
type Cliente = Awaited<ReturnType<typeof createClient>>;

/** O Supabase devolve no máximo 1.000 linhas por pedido: lê em páginas para a conta não sair menor. */
async function contarVisitas(db: Cliente): Promise<{ dia: string; n: number }[]> {
  const desde = new Date(Date.now() - DIAS * 86_400_000).toISOString();
  const pagina = (i: number) =>
    db
      .from("visits")
      .select("created_at", i ? undefined : { count: "exact" })
      .gte("created_at", desde)
      .order("created_at")
      .range(i * 1000, i * 1000 + 999);
  const primeira = await pagina(0);
  const paginas = Math.min(40, Math.ceil((primeira.count ?? 0) / 1000));
  const resto = await Promise.all(Array.from({ length: Math.max(0, paginas - 1) }, (_, i) => pagina(i + 1)));
  const por = new Map<string, number>();
  for (let i = DIAS - 1; i >= 0; i--) por.set(diaSP(new Date(Date.now() - i * 86_400_000)), 0);
  for (const { created_at } of [primeira, ...resto].flatMap((r) => r.data ?? [])) {
    const d = diaSP(new Date(created_at as string));
    if (por.has(d)) por.set(d, (por.get(d) ?? 0) + 1);
  }
  return [...por].map(([dia, n]) => ({ dia, n }));
}
const visitasDoAdmin = unstable_cache(() => contarVisitas(createAdminClient() as Cliente), ["painel-visitas-v1"], {
  revalidate: 300,
});

function alertasDe(sistemas: SistemaPainel[]): Alerta[] {
  const saida: Alerta[] = [];
  for (const s of sistemas) {
    const href = `/dashboard/products/${s.slug}`;
    if (s.estado.online === false)
      saida.push({
        id: `${s.slug}-off`,
        tom: "ruim",
        titulo: `${s.nome} fora do ar`,
        detalhe: "Monitor do Portal",
        href,
      });
    if (s.sslDias != null && s.sslDias < 21)
      saida.push({
        id: `${s.slug}-ssl`,
        tom: s.sslDias < 7 ? "ruim" : "atencao",
        titulo: `Certificado de ${s.nome}`,
        detalhe: s.sslDias < 0 ? "Vencido" : `Vence em ${s.sslDias} dias`,
        href,
      });
    if ((s.stripe?.atrasadas ?? 0) > 0)
      saida.push({
        id: `${s.slug}-atraso`,
        tom: "atencao",
        titulo: `Pagamento atrasado em ${s.nome}`,
        detalhe: `${s.stripe?.atrasadas} assinatura(s)`,
        href,
      });
    if (s.estado.nota != null && s.estado.nota < 70)
      saida.push({
        id: `${s.slug}-nota`,
        tom: "atencao",
        titulo: `${s.nome} com nota ${s.estado.nota}`,
        detalhe: "Cadastro incompleto no Portal",
        href,
      });
    if (!s.auditado)
      saida.push({
        id: `${s.slug}-aud`,
        tom: "atencao",
        titulo: `${s.nome} sem auditoria`,
        detalhe: "Rode em Produtos",
        href,
      });
  }
  return saida.sort((a, b) => Number(b.tom === "ruim") - Number(a.tom === "ruim"));
}

/** Administrador vê a carteira toda. Os outros veem só os próprios sistemas, pela regra do banco (RLS). */
export async function lerPainel(): Promise<Painel> {
  const sessao = await createClient();
  const {
    data: { user },
  } = await sessao.auth.getUser();
  const admin = ehAdmin(user);
  const db = admin ? (createAdminClient() as Cliente) : sessao;
  const [{ data: produtos }, visitas, { data: perfil }] = await Promise.all([
    db
      .from("saas_products")
      .select("slug,name,category,domain,vercel_url,image_url,social")
      .neq("status", "arquivado")
      .order("sort_order"),
    admin ? visitasDoAdmin() : contarVisitas(sessao),
    sessao
      .from("profiles")
      .select("name")
      .eq("id", user?.id ?? "")
      .maybeSingle(),
  ]);

  const agora = Date.now();
  const sistemas = (produtos ?? []).map((p): SistemaPainel => {
    const social = p.social ?? {};
    const estado: Partial<Estado> = social.portal ?? {};
    return {
      slug: p.slug,
      nome: p.name,
      area: p.category || "Outros",
      host: String(p.vercel_url || p.domain || p.slug)
        .replace(/^https?:\/\/(www\.)?/, "")
        .replace(/\/$/, ""),
      icone: p.image_url ?? null,
      estado,
      stripe: social.stripe ?? null,
      planos: social.planos ?? [],
      nota: social.security?.audited ? (social.security.grade ?? null) : null,
      auditado: social.security?.audited ? (social.security.audited_at ?? null) : null,
      sslDias: estado.ssl ? diasSSL({ estado } as Parameters<typeof diasSSL>[0], agora) : null,
    };
  });
  const soma = (k: keyof Stripe) => sistemas.reduce((t, s) => t + Number(s.stripe?.[k] ?? 0), 0);
  const mrr = soma("mrr");
  const lidos = sistemas.map((s) => s.stripe?.lido_em ?? "").filter(Boolean);
  return {
    nome: (perfil?.name || user?.user_metadata?.name || user?.email?.split("@")[0] || "").split(" ")[0],
    admin,
    sistemas,
    visitas,
    totais: {
      mrr,
      arr: mrr * 12,
      ativas: soma("ativas"),
      teste: soma("teste"),
      canceladas: soma("canceladas"),
      atrasadas: soma("atrasadas"),
      cadastrados: soma("clientes"),
      recebido: soma("recebido"),
      pagantes: sistemas.filter((s) => (s.stripe?.ativas ?? 0) > 0).length,
    },
    alertas: alertasDe(sistemas),
    lidoEm: lidos.sort().at(-1) ?? null,
  };
}
