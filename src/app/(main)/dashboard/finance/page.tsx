import { Bloco, Grade, Linhas, Numero, Rosca, Topo } from "@/components/bento";
import { diaSP, mesCurto, n1 } from "@/lib/formatos";
import { tudo } from "@/lib/paginas";
import { createClient } from "@/lib/supabase/server";

import { TabelasFinanceiro } from "./_components/tabelas";

export const dynamic = "force-dynamic";
export const metadata = { title: "Financeiro" };

export type Lancamento = {
  id: string;
  type: string;
  category: string | null;
  description: string | null;
  amount: number;
  date: string;
  product_id: string | null;
};
export type Resultado = { id: string; slug: string; nome: string; receita: number; custo: number };

export default async function Page() {
  const db = await createClient();
  const [{ data }, linhas] = await Promise.all([
    db
      .from("saas_products")
      .select("id,slug,name,monthly_revenue,monthly_cost")
      .neq("status", "arquivado")
      .order("sort_order"),
    tudo<Lancamento>(() =>
      db
        .from("saas_finances")
        .select("id,type,category,description,amount,date,product_id")
        .order("date", { ascending: false })
        .order("id"),
    ),
  ]);
  const produtos: Resultado[] = (data ?? []).map((p) => ({
    id: p.id,
    slug: p.slug,
    nome: p.name,
    receita: Number(p.monthly_revenue || 0),
    custo: Number(p.monthly_cost || 0),
  }));
  const receita = produtos.reduce((t, p) => t + p.receita, 0);
  const custo = produtos.reduce((t, p) => t + p.custo, 0);
  const lucro = receita - custo;

  const [ano, mes] = diaSP().split("-").map(Number);
  const meses = Array.from({ length: 12 }, (_, i) =>
    new Date(Date.UTC(ano, mes - 1 - (11 - i), 1)).toISOString().slice(0, 7),
  );
  const por = new Map(meses.map((m) => [m, { receita: 0, despesa: 0 }]));
  const categorias = new Map<string, number>();
  for (const l of linhas) {
    const m = por.get(l.date?.slice(0, 7));
    if (!m) continue;
    const v = Number(l.amount || 0);
    if (l.type === "receita") m.receita += v;
    else {
      m.despesa += v;
      categorias.set(l.category || "Sem categoria", (categorias.get(l.category || "Sem categoria") ?? 0) + v);
    }
  }
  const serie = meses.map((m) => por.get(m) ?? { receita: 0, despesa: 0 });

  return (
    <div className="flex flex-col gap-3">
      <Topo
        titulo="Financeiro"
        texto="Assinaturas de hoje, custos cadastrados em cada produto e os lançamentos registrados."
      />
      <Grade>
        <Numero
          tom="cor"
          rotulo="Receita por mês"
          valor={receita}
          formato="brl"
          nota="Assinaturas de todos os sistemas"
        />
        <Numero
          rotulo="Custo por mês"
          valor={custo}
          formato="brl"
          nota={custo ? "Cadastrado em cada produto" : "Nenhum custo cadastrado ainda"}
        />
        <Numero
          tom={lucro < 0 ? "escuro" : "claro"}
          rotulo="Sobra por mês"
          valor={lucro}
          formato="brl"
          nota={receita ? `${n1((lucro / receita) * 100)}% da receita` : "Sem receita no momento"}
        />
        <Numero rotulo="Em doze meses" valor={lucro * 12} formato="brl" nota="Se nada mudar" />
        <Bloco titulo="Lançamentos dos últimos 12 meses" className="sm:col-span-2 lg:col-span-3">
          <Linhas
            rotulos={meses.map(mesCurto)}
            series={[
              { nome: "Receita", cor: "var(--bt-linha)", area: true, valores: serie.map((s) => s.receita) },
              { nome: "Despesa", cor: "var(--bt-cor2)", valores: serie.map((s) => s.despesa) },
              { nome: "Resultado", cor: "var(--foreground)", valores: serie.map((s) => s.receita - s.despesa) },
            ]}
          />
        </Bloco>
        <Bloco titulo="Despesas por categoria" nota="Últimos 12 meses">
          <Rosca
            formato="brl"
            centro="em despesas"
            dados={[...categorias].sort((a, b) => b[1] - a[1]).map(([nome, valor]) => ({ nome, valor }))}
          />
        </Bloco>
      </Grade>
      <TabelasFinanceiro produtos={produtos} lancamentos={linhas.slice(0, 200)} total={linhas.length} />
    </div>
  );
}
