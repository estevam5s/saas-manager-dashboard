import { Bloco, Colunas, Faixas, Grade, Numero, Rosca, Topo } from "@/components/bento";
import { diaSP, lerData, n1 } from "@/lib/formatos";
import { tudo } from "@/lib/paginas";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
export const metadata = { title: "Análises" };

type Visita = {
  id: string;
  country: string | null;
  device: string | null;
  referrer: string | null;
  created_at: string;
};
type Produto = {
  slug: string;
  name: string;
  category: string | null;
  clients: number | null;
  monthly_revenue: number | null;
};

const paises = new Intl.DisplayNames("pt-BR", { type: "region" });
const pais = (c: string) => {
  try {
    return /^[A-Z]{2}$/.test(c) ? (paises.of(c) ?? c) : c;
  } catch {
    return c;
  }
};
const APARELHO: Record<string, string> = { mobile: "Celular", desktop: "Computador", tablet: "Tablet" };
const origem = (r: string) => {
  try {
    return new URL(/^https?:/.test(r) ? r : `https://${r}`).hostname.replace(/^www\./, "");
  } catch {
    return r.slice(0, 40);
  }
};
const contar = (itens: (string | null)[], vazio: string) => {
  const m = new Map<string, number>();
  for (const i of itens) m.set(i || vazio, (m.get(i || vazio) ?? 0) + 1);
  return [...m].sort((a, b) => b[1] - a[1]).map(([nome, valor]) => ({ nome, valor }));
};

export default async function Page() {
  const db = await createClient();
  const DIA = 86_400_000;
  const desde = new Date(Date.now() - 60 * DIA).toISOString();
  const [todas, { data }] = await Promise.all([
    tudo<Visita>(() =>
      db
        .from("visits")
        .select("id,country,device,referrer,created_at")
        .gte("created_at", desde)
        .order("created_at")
        .order("id"),
    ),
    db
      .from("saas_products")
      .select("slug,name,category,clients,monthly_revenue")
      .neq("status", "arquivado")
      .order("monthly_revenue", { ascending: false }),
  ]);
  const lista = (data ?? []) as Produto[];

  const dias = new Map(Array.from({ length: 30 }, (_, i) => [diaSP(new Date(Date.now() - (29 - i) * DIA)), 0]));
  const visitas: Visita[] = [];
  let antes = 0;
  for (const v of todas) {
    const d = diaSP(new Date(v.created_at));
    if (dias.has(d)) {
      dias.set(d, (dias.get(d) ?? 0) + 1);
      visitas.push(v);
    } else antes++;
  }
  const porDia = [...dias].map(([d, valor]) => ({
    nome: lerData(d).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", timeZone: "America/Sao_Paulo" }),
    valor,
  }));
  const horas = Array.from({ length: 24 }, (_, h) => ({ nome: `${h}h`, valor: 0 }));
  for (const v of visitas)
    horas[
      Number(new Date(v.created_at).toLocaleString("en-GB", { hour: "2-digit", timeZone: "America/Sao_Paulo" })) % 24
    ].valor++;

  const receita = lista.reduce((t, p) => t + Number(p.monthly_revenue || 0), 0);
  const assinantes = lista.reduce((t, p) => t + Number(p.clients || 0), 0);
  const areas = new Map<string, { n: number; receita: number }>();
  for (const p of lista) {
    const a = areas.get(p.category || "Outros") ?? { n: 0, receita: 0 };
    areas.set(p.category || "Outros", { n: a.n + 1, receita: a.receita + Number(p.monthly_revenue || 0) });
  }
  const mudou = antes ? ((visitas.length - antes) / antes) * 100 : null;

  return (
    <div className="flex flex-col gap-3">
      <Topo titulo="Análises" texto="Visitas dos últimos 30 dias e comparação entre os sistemas da carteira." />
      <Grade>
        <Numero
          tom="cor"
          rotulo="Visitas em 30 dias"
          valor={visitas.length}
          nota={
            mudou == null
              ? "Sem período anterior para comparar"
              : `${mudou >= 0 ? "+" : "−"}${n1(Math.abs(mudou))}% sobre os 30 dias de antes`
          }
        />
        <Numero
          rotulo="Média por dia"
          valor={visitas.length / 30}
          formato="n1"
          serie={porDia.slice(-14).map((d) => d.valor)}
        />
        <Bloco titulo="Visitas por dia" className="sm:col-span-2 lg:row-span-2">
          <Colunas dados={porDia} altura={180} />
        </Bloco>
        <Numero rotulo="Receita por mês" valor={receita} formato="brl" nota={`${lista.length} sistemas`} />
        <Numero
          rotulo="Receita por assinante"
          valor={assinantes ? receita / assinantes : "sem dado"}
          formato="brl"
          nota={`${assinantes} assinantes`}
        />
        <Bloco titulo="Aparelhos">
          <Rosca
            centro="visitas"
            dados={contar(
              visitas.map((v) => v.device),
              "Não informado",
            ).map((d) => ({ ...d, nome: APARELHO[d.nome] ?? d.nome }))}
          />
        </Bloco>
        <Bloco titulo="Países">
          <Faixas
            vazio="Nenhuma visita com país."
            dados={contar(visitas.map((v) => v.country).filter(Boolean), "").map((d) => ({ ...d, nome: pais(d.nome) }))}
            cor="var(--bt-c3)"
          />
        </Bloco>
        <Bloco titulo="De onde vieram">
          <Faixas
            dados={contar(
              visitas.map((v) => (v.referrer ? origem(v.referrer) : null)),
              "Direto",
            )}
            cor="var(--bt-c4)"
          />
        </Bloco>
        <Bloco titulo="Hora do dia" nota="Horário de Brasília">
          <Colunas dados={horas} altura={120} cor="var(--bt-cor2)" />
        </Bloco>
        <Bloco titulo="Receita por sistema" nota="Assinaturas, por mês" className="sm:col-span-2">
          <Faixas
            formato="brl"
            limite={8}
            dados={lista.map((p) => ({
              nome: p.name,
              valor: Number(p.monthly_revenue || 0),
              href: `/dashboard/products/${p.slug}`,
            }))}
          />
        </Bloco>
        <Bloco titulo="Assinantes por sistema" className="sm:col-span-2">
          <Faixas
            limite={8}
            cor="var(--bt-cor2)"
            dados={[...lista]
              .sort((a, b) => Number(b.clients || 0) - Number(a.clients || 0))
              .map((p) => ({ nome: p.name, valor: Number(p.clients || 0), href: `/dashboard/products/${p.slug}` }))}
          />
        </Bloco>
        <Bloco titulo="Sistemas por área" className="sm:col-span-2">
          <Rosca
            centro="sistemas"
            dados={[...areas].map(([nome, a]) => ({ nome, valor: a.n })).sort((a, b) => b.valor - a.valor)}
          />
        </Bloco>
        <Bloco titulo="Receita por área" className="sm:col-span-2">
          <Faixas
            formato="brl"
            dados={[...areas].map(([nome, a]) => ({ nome, valor: a.receita })).sort((a, b) => b.valor - a.valor)}
          />
        </Bloco>
      </Grade>
    </div>
  );
}
