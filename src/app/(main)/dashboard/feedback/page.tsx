import { redirect } from "next/navigation";

import { Bloco, Grade, Numero, Rosca, Selo, type TomSelo, Topo, Vazio } from "@/components/bento";
import { dataBR } from "@/lib/formatos";
import { ehAdmin } from "@/lib/papel";
import { createAdminClient, createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
export const metadata = { title: "Opiniões" };

type Opiniao = {
  id: number;
  name: string | null;
  email: string | null;
  type: string;
  message: string;
  page: string | null;
  created_at: string;
};
const TIPO: Record<string, [string, TomSelo]> = {
  sugestao: ["Sugestão", "lilas"],
  elogio: ["Elogio", "bom"],
  critica: ["Crítica", "atencao"],
  bug: ["Problema", "ruim"],
  outro: ["Outro", "neutro"],
};

export default async function Page() {
  const {
    data: { user },
  } = await (await createClient()).auth.getUser();
  if (!ehAdmin(user)) redirect("/dashboard/billing");
  const { data, count } = await createAdminClient()
    .from("feedback")
    .select("*", { count: "exact" })
    .order("created_at", { ascending: false })
    .limit(300);
  const itens = (data ?? []) as Opiniao[];
  const de = (t: string) => itens.filter((i) => i.type === t).length;
  const mes = Date.now() - 30 * 86_400_000;
  return (
    <div className="flex flex-col gap-3">
      <Topo titulo="Opiniões" texto="O que as pessoas escreveram pelo formulário do site e do painel." />
      <Grade>
        <Numero
          tom="cor"
          rotulo="Recebidas"
          valor={count ?? itens.length}
          nota={`${itens.filter((i) => Date.parse(i.created_at) > mes).length} nos últimos 30 dias`}
        />
        <Numero tom={de("bug") ? "escuro" : "claro"} rotulo="Problemas relatados" valor={de("bug")} />
        <Bloco titulo="Por tipo" className="sm:col-span-2">
          <Rosca centro="opiniões" dados={Object.entries(TIPO).map(([k, [nome]]) => ({ nome, valor: de(k) }))} />
        </Bloco>
      </Grade>
      <Bloco titulo="Mensagens">
        {itens.length ? (
          <ul className="divide-y">
            {itens.map((i) => (
              <li key={i.id} className="py-4 first:pt-0 last:pb-0">
                <div className="flex flex-wrap items-center gap-2 text-sm">
                  <Selo tom={TIPO[i.type]?.[1]}>{TIPO[i.type]?.[0] ?? i.type}</Selo>
                  <span className="font-medium">{i.name || "Sem nome"}</span>
                  {i.email && (
                    <a href={`mailto:${i.email}`} className="text-[13px] text-muted-foreground hover:underline">
                      {i.email}
                    </a>
                  )}
                  <span className="ml-auto text-[13px] text-muted-foreground">{dataBR(i.created_at)}</span>
                </div>
                <p className="mt-2 max-w-prose whitespace-pre-wrap text-sm">{i.message}</p>
                {i.page && <p className="mt-1 font-mono text-[12px] text-muted-foreground">{i.page}</p>}
              </li>
            ))}
          </ul>
        ) : (
          <Vazio>Nenhuma opinião ainda.</Vazio>
        )}
      </Bloco>
    </div>
  );
}
