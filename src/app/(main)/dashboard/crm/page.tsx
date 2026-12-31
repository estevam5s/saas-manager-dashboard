import { Bloco, Colunas, Grade, Numero, Rosca, Selo, Topo, Vazio } from "@/components/bento";
import { dataBR, diaSP, mesCurto } from "@/lib/formatos";
import { tudo } from "@/lib/paginas";
import { createClient } from "@/lib/supabase/server";

import { KanbanBoard } from "../kanban/_components/kanban-board";
import { ClientesCrm } from "./_components/clientes";

export const dynamic = "force-dynamic";
export const metadata = { title: "CRM" };

type Perfil = { id: string; name: string | null; email: string | null; role: string; created_at: string };
type Assinatura = { user_id: string; plan_slug: string | null; status: string };
const SITUACAO: Record<string, string> = {
  active: "Pagando",
  trialing: "Em teste",
  past_due: "Atrasada",
  canceled: "Cancelada",
  incomplete: "Incompleta",
  unpaid: "Não paga",
};

export default async function Page() {
  const db = await createClient();
  const [perfis, assinaturas, { data: mensagens, count }, { data: tarefas }] = await Promise.all([
    tudo<Perfil>(() =>
      db.from("profiles").select("id,name,email,role,created_at").order("created_at", { ascending: false }).order("id"),
    ),
    tudo<Assinatura>(() => db.from("subscriptions").select("user_id,plan_slug,status").order("user_id")),
    db
      .from("contact_messages")
      .select("id,name,email,subject,message,status,created_at", { count: "exact" })
      .order("created_at", { ascending: false })
      .limit(12),
    db.from("kanban_tasks").select("id,title,description,status").order("created_at", { ascending: true }),
  ]);
  const clientes = perfis.filter((p) => p.role !== "admin");
  const por = new Map(assinaturas.map((s) => [s.user_id, s]));
  const de = (st: string) => clientes.filter((c) => por.get(c.id)?.status === st).length;

  const [ano, mes] = diaSP().split("-").map(Number);
  const meses = Array.from({ length: 12 }, (_, i) =>
    new Date(Date.UTC(ano, mes - 1 - (11 - i), 1)).toISOString().slice(0, 7),
  );
  const novos = new Map(meses.map((m) => [m, 0]));
  for (const c of clientes) {
    const m = c.created_at ? diaSP(new Date(c.created_at)).slice(0, 7) : "";
    if (novos.has(m)) novos.set(m, (novos.get(m) ?? 0) + 1);
  }
  const planos = new Map<string, number>();
  for (const c of clientes) {
    const pl = por.get(c.id)?.plan_slug ?? "gratuito";
    planos.set(pl, (planos.get(pl) ?? 0) + 1);
  }

  return (
    <div className="flex flex-col gap-3">
      <Topo titulo="CRM" texto="Quem se cadastrou no Saastra, em que plano está, o que escreveu e o que falta fazer." />
      <Grade>
        <Numero
          tom="cor"
          rotulo="Clientes"
          valor={clientes.length}
          nota={`${novos.get(meses[11]) ?? 0} novos neste mês`}
        />
        <Numero rotulo="Pagando" valor={de("active")} nota={`${de("trialing")} em teste`} />
        <Bloco titulo="Cadastros por mês" className="sm:col-span-2 lg:row-span-2">
          <Colunas
            dados={[...novos].map(([m, valor]) => ({
              nome: mesCurto(m),
              dica: `${mesCurto(m)} de ${m.slice(0, 4)}`,
              valor,
            }))}
          />
        </Bloco>
        <Numero rotulo="Mensagens recebidas" valor={count ?? 0} nota="Pelo formulário de contato" />
        <Bloco titulo="Planos">
          <Rosca
            centro="clientes"
            dados={[...planos].sort((a, b) => b[1] - a[1]).map(([nome, valor]) => ({ nome, valor }))}
          />
        </Bloco>
      </Grade>

      <div className="grid gap-3 lg:grid-cols-2">
        <Bloco titulo="Mensagens recentes">
          {mensagens?.length ? (
            <ul className="-mx-2 divide-y">
              {mensagens.map((m) => (
                <li key={m.id}>
                  <details className="group px-2 py-3">
                    <summary className="flex cursor-pointer list-none items-start justify-between gap-3">
                      <span className="min-w-0">
                        <span className="block truncate font-medium text-sm">{m.subject || "Sem assunto"}</span>
                        <span className="block truncate text-[13px] text-muted-foreground">
                          {[m.name, m.email].filter(Boolean).join(", ")}
                        </span>
                      </span>
                      <span className="shrink-0 text-[13px] text-muted-foreground">{dataBR(m.created_at)}</span>
                    </summary>
                    <p className="mt-2 whitespace-pre-wrap text-sm">{m.message}</p>
                    {m.email && (
                      <a
                        href={`mailto:${m.email}`}
                        className="mt-2 inline-block text-[13px] underline underline-offset-4"
                      >
                        Responder por e-mail
                      </a>
                    )}
                    {m.status && (
                      <span className="ml-3">
                        <Selo>{m.status}</Selo>
                      </span>
                    )}
                  </details>
                </li>
              ))}
            </ul>
          ) : (
            <Vazio>Nenhuma mensagem ainda.</Vazio>
          )}
        </Bloco>
        <ClientesCrm
          clientes={clientes.map((c) => ({
            id: c.id,
            nome: c.name || c.email || "Sem nome",
            email: c.email,
            plano: por.get(c.id)?.plan_slug ?? "gratuito",
            situacao: SITUACAO[por.get(c.id)?.status ?? ""] ?? "Sem assinatura",
            desde: c.created_at,
          }))}
        />
      </div>

      <Bloco titulo="Funil e tarefas" nota="Arraste entre as colunas. No celular, use as setas de cada cartão.">
        <KanbanBoard initial={tarefas ?? []} />
      </Bloco>
    </div>
  );
}
