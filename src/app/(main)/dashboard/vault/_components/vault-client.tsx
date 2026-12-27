"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { useRouter } from "next/navigation";

import {
  Check,
  CircleCheck,
  CircleX,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  Loader2,
  Pencil,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { GRUPOS, rotulo } from "@/lib/cofre";
import { cn } from "@/lib/utils";

type Chave = {
  id: string;
  chave: string;
  grupo: string;
  segredo: boolean;
  valor: string;
  em: string | null;
  inutil: boolean;
};
export type SistemaCofre = {
  id: string;
  slug: string;
  nome: string;
  area: string;
  url: string | null;
  icone: string | null;
  ref: string | null;
  chaves: Chave[];
};
export type InfraCofre = {
  id: string;
  categoria: string;
  servico: string;
  rotulo: string;
  segredo: boolean;
  valor: string;
  url: string | null;
};
export type AcessoCofre = { id: string; action: string; detail: string | null; created_at: string };
type Teste = { chave: string; estado: "ok" | "recusada" | "sem_resposta"; nota: string };
type Rotinas = { count?: number; active?: number; note?: string; error?: string };
type Produtos = {
  count?: number;
  priceCount?: number;
  note?: string;
  error?: string;
  products?: { id: string; name: string; prices: { id: string; label: string }[] }[];
};

const SEGUNDOS = 30;
const NOMES = [
  "SUPABASE_URL",
  "SUPABASE_REF",
  "SUPABASE_ANON_KEY",
  "SUPABASE_SERVICE_ROLE_KEY",
  "SUPABASE_ACCESS_TOKEN",
  "STRIPE_APP",
  "STRIPE_SECRET_KEY",
  "STRIPE_RESTRICTED_KEY",
  "STRIPE_PUBLISHABLE_KEY",
  "STRIPE_WEBHOOK_SECRET",
  "GOOGLE_CLIENT_ID",
  "GOOGLE_CLIENT_SECRET",
  "GITHUB_CLIENT_ID",
  "GITHUB_CLIENT_SECRET",
  "NEXT_PUBLIC_TURNSTILE_SITE_KEY",
  "TURNSTILE_SECRET_KEY",
];
const ACOES: Record<string, string> = {
  "cofre.viu": "viu",
  "cofre.copiou": "copiou",
  "cofre.criou": "guardou",
  "cofre.trocou": "trocou",
  "cofre.apagou": "apagou",
};

async function pedir<T>(url: string, method: string, corpo?: unknown): Promise<T> {
  const r = await fetch(url, {
    method,
    headers: corpo ? { "Content-Type": "application/json" } : undefined,
    body: corpo ? JSON.stringify(corpo) : undefined,
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || "Não deu certo. Tente de novo.");
  return j as T;
}
const falha = (e: unknown) => toast.error(e instanceof Error ? e.message : "Não deu certo.");

function Valor({
  id,
  origem,
  segredo,
  valor,
  url,
}: {
  id: string;
  origem: "sistema" | "infra";
  segredo: boolean;
  valor: string;
  url?: string | null;
}) {
  const [aberto, setAberto] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [copiado, setCopiado] = useState(false);
  const relogio = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(relogio.current), []);
  // Sai da tela sozinho, e na hora se a pessoa trocar de aba.
  useEffect(() => {
    if (aberto == null) return;
    const some = () => document.hidden && setAberto(null);
    document.addEventListener("visibilitychange", some);
    return () => document.removeEventListener("visibilitychange", some);
  }, [aberto]);

  const buscar = (acao: "ver" | "copiar") =>
    pedir<{ valor: string }>("/api/vault/valor", "POST", { origem, id, acao }).then((r) => r.valor);
  async function ver() {
    clearTimeout(relogio.current);
    if (aberto != null) return setAberto(null);
    setOcupado(true);
    try {
      setAberto(await buscar("ver"));
      relogio.current = setTimeout(() => setAberto(null), SEGUNDOS * 1000);
    } catch (e) {
      falha(e);
    } finally {
      setOcupado(false);
    }
  }
  async function copiar() {
    try {
      await navigator.clipboard.writeText(segredo ? (aberto ?? (await buscar("copiar"))) : valor);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 1500);
    } catch (e) {
      falha(e);
    }
  }
  const icone =
    "grid size-9 shrink-0 place-items-center rounded-lg text-muted-foreground outline-hidden hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring";
  return (
    <span className="flex min-w-0 items-center gap-0.5">
      {url ? (
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-w-0 items-center gap-1 text-[13px] hover:underline"
        >
          <span className="truncate font-mono">{valor.replace(/^https?:\/\//, "")}</span>
          <ExternalLink className="size-3 shrink-0" aria-hidden />
        </a>
      ) : (
        <code
          className={cn(
            "min-w-0 font-mono text-[13px]",
            aberto ? "select-all break-all" : "truncate",
            segredo && !aberto && "text-muted-foreground",
          )}
        >
          {aberto ?? valor}
        </code>
      )}
      <span className="ml-auto flex shrink-0">
        {segredo && (
          <button
            type="button"
            onClick={ver}
            disabled={ocupado}
            className={icone}
            aria-label={aberto ? "Esconder" : "Mostrar por 30 segundos"}
            title={aberto ? "Esconder" : "Mostrar por 30 segundos"}
          >
            {ocupado ? (
              <Loader2 className="size-4 animate-spin" />
            ) : aberto ? (
              <EyeOff className="size-4" />
            ) : (
              <Eye className="size-4" />
            )}
          </button>
        )}
        <button type="button" onClick={copiar} className={icone} aria-label="Copiar" title="Copiar">
          {copiado ? <Check className="size-4 text-emerald-600" /> : <Copy className="size-4" />}
        </button>
      </span>
    </span>
  );
}

function Selo({ t }: { t?: Teste }) {
  if (!t) return null;
  const cor =
    t.estado === "ok"
      ? "text-emerald-700 dark:text-emerald-400"
      : t.estado === "recusada"
        ? "text-red-700 dark:text-red-400"
        : "text-amber-700 dark:text-amber-400";
  const Icone = t.estado === "ok" ? CircleCheck : CircleX;
  return (
    <span className={cn("inline-flex items-center gap-1 text-[12px]", cor)}>
      <Icone className="size-3.5" aria-hidden /> {t.nota}
    </span>
  );
}

type Edicao = { produto: string; chave: string; troca: boolean };

export function VaultClient({
  sistemas,
  infra,
  acessos,
}: {
  sistemas: SistemaCofre[];
  infra: InfraCofre[];
  acessos: AcessoCofre[];
}) {
  const router = useRouter();
  const [aba, setAba] = useState<"sistemas" | "infra" | "acessos">("sistemas");
  const [busca, setBusca] = useState("");
  const [filtro, setFiltro] = useState<"todos" | "problema" | "vazios">("todos");
  const [escolhido, setEscolhido] = useState(() => (sistemas.find((s) => s.chaves.length) ?? sistemas[0])?.id ?? "");
  const [testes, setTestes] = useState<Record<string, Teste[]>>({});
  const [andamento, setAndamento] = useState<{ n: number; de: number } | null>(null);
  const [testando, setTestando] = useState<string | null>(null);
  const [extra, setExtra] = useState<Record<string, { rotinas?: Rotinas; produtos?: Produtos }>>({});
  const [edicao, setEdicao] = useState<Edicao | null>(null);
  const [valorNovo, setValorNovo] = useState("");
  const [gravando, setGravando] = useState(false);
  const [apagar, setApagar] = useState<Chave | null>(null);

  const ruins = useCallback((id: string) => (testes[id] ?? []).filter((t) => t.estado === "recusada").length, [testes]);
  const termo = busca.trim().toLowerCase();
  const lista = sistemas.filter(
    (s) =>
      (!termo ||
        `${s.nome} ${s.area} ${s.ref ?? ""} ${s.chaves.map((c) => c.chave).join(" ")}`.toLowerCase().includes(termo)) &&
      (filtro === "todos" || (filtro === "problema" ? ruins(s.id) > 0 : s.chaves.length === 0)),
  );
  const atual = sistemas.find((s) => s.id === escolhido);
  const comChaves = sistemas.filter((s) => s.chaves.length);
  const totalChaves = sistemas.reduce((t, s) => t + s.chaves.length, 0);
  const recusadas = sistemas.reduce((t, s) => t + ruins(s.id), 0);
  const testados = Object.keys(testes).length;

  async function testar(id: string) {
    const r = await pedir<{ testes: Teste[] }>("/api/vault/testar", "POST", { produto: id });
    setTestes((t) => ({ ...t, [id]: r.testes }));
  }
  async function testarUm(id: string) {
    setTestando(id);
    await testar(id).catch(falha);
    setTestando(null);
  }
  async function testarTodos() {
    const fila = comChaves.map((s) => s.id);
    const de = fila.length;
    let n = 0;
    let erros = 0;
    setAndamento({ n, de });
    await Promise.all(
      Array.from({ length: 4 }, async () => {
        for (let id = fila.shift(); id; id = fila.shift()) {
          await testar(id).catch(() => erros++);
          setAndamento({ n: ++n, de });
        }
      }),
    );
    setAndamento(null);
    if (erros) toast.error(`${erros} sistemas não puderam ser testados.`);
  }
  async function consultar(s: SistemaCofre, qual: "rotinas" | "produtos") {
    setTestando(`${s.id}-${qual}`);
    const url =
      qual === "rotinas" ? `/api/vault/cron?ref=${s.ref}&productId=${s.id}` : `/api/vault/stripe?productId=${s.id}`;
    const r = await fetch(url)
      .then((x) => x.json())
      .catch(() => ({ error: "não respondeu" }));
    setExtra((e) => ({ ...e, [s.id]: { ...e[s.id], [qual]: r } }));
    setTestando(null);
  }
  async function gravar() {
    if (!edicao) return;
    setGravando(true);
    try {
      await pedir("/api/vault/chave", "POST", {
        produto: edicao.produto,
        chave: edicao.chave.trim(),
        valor: valorNovo,
      });
      toast.success(edicao.troca ? "Chave trocada no cofre." : "Chave guardada.");
      setTestes(({ [edicao.produto]: _, ...resto }) => resto);
      setEdicao(null);
      setValorNovo("");
      router.refresh();
    } catch (e) {
      falha(e);
    } finally {
      setGravando(false);
    }
  }
  async function confirmarApagar() {
    if (!apagar) return;
    try {
      await pedir("/api/vault/chave", "DELETE", { id: apagar.id });
      toast.success("Chave apagada do cofre.");
      setApagar(null);
      router.refresh();
    } catch (e) {
      falha(e);
    }
  }

  const categorias = [...new Set(infra.map((i) => i.categoria))];
  const infraVista = infra.filter(
    (i) => !termo || `${i.categoria} ${i.servico} ${i.rotulo}`.toLowerCase().includes(termo),
  );

  return (
    <div className="flex flex-col gap-4">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-semibold text-2xl tracking-tight">Cofre</h1>
          <p className="mt-1 max-w-prose text-muted-foreground text-sm">
            As chaves dos sistemas e da VPS. Cada valor é pedido ao servidor um por vez, some em {SEGUNDOS} segundos e
            deixa registro.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={testarTodos} disabled={!!andamento}>
            {andamento ? <Loader2 className="size-4 animate-spin" /> : <ShieldCheck className="size-4" />}
            {andamento ? `Testando ${andamento.n}/${andamento.de}` : "Testar todas as chaves"}
          </Button>
          <Button
            onClick={() => {
              setValorNovo("");
              setEdicao({ produto: escolhido, chave: "", troca: false });
            }}
          >
            <Plus className="size-4" /> Guardar chave
          </Button>
        </div>
      </header>

      <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-[22px] border bg-border lg:grid-cols-4">
        {[
          ["Sistemas com chaves", `${comChaves.length} de ${sistemas.length}`],
          ["Chaves guardadas", String(totalChaves)],
          ["Recusadas no teste", testados ? String(recusadas) : "teste ainda não feito"],
          ["Itens de infraestrutura", String(infra.length)],
        ].map(([k, v]) => (
          <div key={k} className="bg-card p-5">
            <dt className="text-[13px] text-muted-foreground">{k}</dt>
            <dd
              className={cn(
                "mt-1.5 font-semibold tracking-tight",
                /\d/.test(v) ? "font-mono text-2xl tabular-nums" : "text-[15px] text-muted-foreground",
              )}
            >
              {v}
            </dd>
          </div>
        ))}
      </dl>

      <div className="flex flex-wrap items-center gap-3">
        <div role="tablist" aria-label="Parte do cofre" className="inline-flex rounded-full border bg-card p-0.5">
          {(
            [
              ["sistemas", "Sistemas"],
              ["infra", "VPS e serviços"],
              ["acessos", "Quem abriu"],
            ] as const
          ).map(([k, nome]) => (
            <button
              key={k}
              type="button"
              role="tab"
              aria-selected={aba === k}
              onClick={() => setAba(k)}
              className={cn(
                "min-h-9 rounded-full px-4 font-medium text-[13px]",
                aba === k ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {nome}
            </button>
          ))}
        </div>
        {aba !== "acessos" && (
          <div className="relative w-full sm:ml-auto sm:w-72">
            <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
            <Input
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              aria-label="Buscar no cofre"
              placeholder="Sistema, serviço ou chave"
              className="pl-9"
            />
          </div>
        )}
      </div>

      {aba === "sistemas" && (
        <div className="grid items-start gap-4 lg:grid-cols-[17rem_1fr]">
          <nav
            aria-label="Sistemas"
            className="rounded-[22px] border bg-card p-2 lg:sticky lg:top-16 lg:max-h-[calc(100dvh-5.5rem)] lg:overflow-y-auto"
          >
            <div className="flex gap-1 p-1 pb-2 text-[12px]">
              {(
                [
                  ["todos", "Todos"],
                  ["problema", "Recusadas"],
                  ["vazios", "Sem chave"],
                ] as const
              ).map(([k, nome]) => (
                <button
                  key={k}
                  type="button"
                  aria-pressed={filtro === k}
                  onClick={() => setFiltro(k)}
                  className={cn(
                    "min-h-8 rounded-full px-3",
                    filtro === k ? "bg-muted font-medium" : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {nome}
                </button>
              ))}
            </div>
            <ul className="max-lg:max-h-72 max-lg:overflow-y-auto">
              {lista.map((s) => (
                <li key={s.id}>
                  <button
                    type="button"
                    onClick={() => setEscolhido(s.id)}
                    aria-current={s.id === escolhido || undefined}
                    className={cn(
                      "flex min-h-11 w-full items-center gap-2.5 rounded-xl px-3 text-left text-sm outline-hidden focus-visible:ring-2 focus-visible:ring-ring",
                      s.id === escolhido ? "bg-muted font-medium" : "hover:bg-muted/60",
                    )}
                  >
                    <span className="min-w-0 flex-1 truncate">{s.nome}</span>
                    {ruins(s.id) > 0 ? (
                      <span className="text-[12px] text-red-700 dark:text-red-400">
                        {ruins(s.id)} recusada{ruins(s.id) > 1 && "s"}
                      </span>
                    ) : (
                      <span className="font-mono text-[12px] text-muted-foreground tabular-nums">
                        {s.chaves.length || "vazio"}
                      </span>
                    )}
                  </button>
                </li>
              ))}
              {lista.length === 0 && (
                <li className="px-3 py-6 text-center text-muted-foreground text-sm">
                  {filtro === "problema" && !testados ? "Teste as chaves primeiro." : "Nenhum sistema aqui."}
                </li>
              )}
            </ul>
          </nav>

          {atual && (
            <section aria-label={atual.nome} className="min-w-0 rounded-[22px] border bg-card p-5">
              <header className="flex flex-wrap items-center gap-3">
                <div className="mr-auto min-w-0">
                  <h2 className="font-semibold text-xl tracking-tight">{atual.nome}</h2>
                  <p className="text-[13px] text-muted-foreground">
                    {atual.area}
                    {atual.url && (
                      <>
                        {", "}
                        <a
                          href={atual.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="underline-offset-2 hover:underline"
                        >
                          {atual.url.replace(/^https?:\/\//, "")}
                        </a>
                      </>
                    )}
                  </p>
                </div>
                {atual.chaves.length > 0 && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => testarUm(atual.id)}
                    disabled={testando === atual.id}
                  >
                    {testando === atual.id ? (
                      <Loader2 className="size-4 animate-spin" />
                    ) : (
                      <ShieldCheck className="size-4" />
                    )}{" "}
                    Testar chaves
                  </Button>
                )}
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setValorNovo("");
                    setEdicao({ produto: atual.id, chave: "", troca: false });
                  }}
                >
                  <Plus className="size-4" /> Guardar chave
                </Button>
              </header>

              {atual.chaves.length === 0 && (
                <p className="mt-6 rounded-2xl bg-muted p-5 text-sm">
                  Nenhuma chave guardada para este sistema. As chaves dele podem estar só no painel da hospedagem ou no
                  .env do projeto.
                </p>
              )}

              {GRUPOS.map((g) => {
                const chaves = atual.chaves.filter((c) => c.grupo === g.id);
                if (!chaves.length) return null;
                const x = extra[atual.id];
                return (
                  <div key={g.id} className="mt-6">
                    <h3 className="mb-1 font-medium text-[13px] text-muted-foreground">{g.nome}</h3>
                    <ul className="divide-y border-y">
                      {chaves.map((c) => (
                        <li key={c.id} className="grid items-center gap-x-4 py-1.5 md:grid-cols-[15rem_1fr_auto]">
                          <span className="text-sm">
                            {rotulo(c.chave)}
                            <span className="block">
                              <Selo t={testes[atual.id]?.find((t) => t.chave === c.chave)} />
                            </span>
                          </span>
                          {c.inutil ? (
                            <span className="py-2 text-[13px] text-amber-700 dark:text-amber-400">
                              Foi guardado cifrado pela Vercel e não serve. Cole o valor original em Trocar.
                            </span>
                          ) : (
                            <Valor
                              id={c.id}
                              origem="sistema"
                              segredo={c.segredo}
                              valor={c.valor}
                              url={/^https?:\/\//.test(c.valor) ? c.valor : null}
                            />
                          )}
                          <span className="flex max-md:hidden">
                            <button
                              type="button"
                              onClick={() => {
                                setValorNovo("");
                                setEdicao({ produto: atual.id, chave: c.chave, troca: true });
                              }}
                              aria-label={`Trocar ${rotulo(c.chave)}`}
                              title="Trocar"
                              className="grid size-9 place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
                            >
                              <Pencil className="size-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setApagar(c)}
                              aria-label={`Apagar ${rotulo(c.chave)}`}
                              title="Apagar"
                              className="grid size-9 place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-destructive"
                            >
                              <Trash2 className="size-4" />
                            </button>
                          </span>
                        </li>
                      ))}
                    </ul>
                    {g.id === "supabase" && atual.ref && (
                      <div className="mt-2 flex flex-wrap items-center gap-3 text-[13px]">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => consultar(atual, "rotinas")}
                          disabled={testando === `${atual.id}-rotinas`}
                        >
                          {testando === `${atual.id}-rotinas` && <Loader2 className="size-4 animate-spin" />} Ver
                          rotinas agendadas
                        </Button>
                        {x?.rotinas && (
                          <span className="text-muted-foreground">
                            {x.rotinas.error ||
                              x.rotinas.note ||
                              `${x.rotinas.active} de ${x.rotinas.count} rotinas ativas`}
                          </span>
                        )}
                      </div>
                    )}
                    {g.id === "stripe" && (
                      <div className="mt-2 text-[13px]">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => consultar(atual, "produtos")}
                          disabled={testando === `${atual.id}-produtos`}
                        >
                          {testando === `${atual.id}-produtos` && <Loader2 className="size-4 animate-spin" />} Ver
                          produtos e preços
                        </Button>
                        {x?.produtos && (x.produtos.error || x.produtos.note || !x.produtos.count) && (
                          <span className="ml-3 text-muted-foreground">
                            {x.produtos.error || x.produtos.note || "Nenhum produto ativo nesta conta."}
                          </span>
                        )}
                        {!!x?.produtos?.count && (
                          <ul className="mt-2 divide-y rounded-2xl bg-muted px-4">
                            {x.produtos.products?.map((p) => (
                              <li key={p.id} className="flex flex-wrap justify-between gap-x-4 py-2">
                                <span>{p.name}</span>
                                <span className="font-mono text-muted-foreground tabular-nums">
                                  {p.prices.map((v) => v.label).join(", ") || "sem preço ativo"}
                                </span>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </section>
          )}
        </div>
      )}

      {aba === "infra" && (
        <div className="flex flex-col gap-3">
          {categorias.map((c, i) => {
            const itens = infraVista.filter((x) => x.categoria === c);
            if (!itens.length) return null;
            return (
              <details
                key={`${c}-${termo ? "busca" : "tudo"}`}
                open={!!termo || i < 3}
                className="group rounded-[22px] border bg-card"
              >
                <summary className="flex min-h-14 cursor-pointer items-center gap-3 px-5 font-medium">
                  <span className="flex-1">{c}</span>
                  <span className="font-mono text-[12px] text-muted-foreground">{itens.length}</span>
                </summary>
                <ul className="divide-y border-t px-5">
                  {itens.map((x) => (
                    <li key={x.id} className="grid items-center gap-x-4 py-1.5 md:grid-cols-[15rem_1fr]">
                      <span className="text-sm">
                        {x.servico}
                        <span className="block text-[13px] text-muted-foreground">{x.rotulo}</span>
                      </span>
                      <Valor id={x.id} origem="infra" segredo={x.segredo} valor={x.valor} url={x.url} />
                    </li>
                  ))}
                </ul>
              </details>
            );
          })}
          {infraVista.length === 0 && (
            <p className="py-10 text-center text-muted-foreground text-sm">Nada encontrado.</p>
          )}
        </div>
      )}

      {aba === "acessos" && (
        <section className="rounded-[22px] border bg-card px-5">
          {acessos.length === 0 ? (
            <p className="py-10 text-center text-muted-foreground text-sm">
              Ninguém abriu nenhuma chave desde que o registro começou.
            </p>
          ) : (
            <ul className="divide-y">
              {acessos.map((a) => {
                const [quem, ...oque] = (a.detail ?? "").split(": ");
                return (
                  <li key={a.id} className="flex flex-wrap justify-between gap-x-4 py-3 text-sm">
                    <span>
                      <span className="font-medium">{quem}</span> {ACOES[a.action] ?? a.action} {oque.join(": ")}
                    </span>
                    <time dateTime={a.created_at} className="text-muted-foreground" suppressHydrationWarning>
                      {new Date(a.created_at).toLocaleString("pt-BR", {
                        dateStyle: "short",
                        timeStyle: "short",
                        timeZone: "America/Sao_Paulo",
                      })}
                    </time>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      )}

      <Dialog open={!!edicao} onOpenChange={(v) => !v && setEdicao(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{edicao?.troca ? `Trocar ${rotulo(edicao.chave)}` : "Guardar chave"}</DialogTitle>
            <DialogDescription>
              Muda só o que está no cofre. O sistema continua com a chave que está na hospedagem dele até você trocar lá
              também.
            </DialogDescription>
          </DialogHeader>
          {edicao && (
            <form
              id="form-chave"
              className="flex flex-col gap-4"
              onSubmit={(e) => {
                e.preventDefault();
                void gravar();
              }}
            >
              {!edicao.troca && (
                <>
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="ck-sis">Sistema</Label>
                    <select
                      id="ck-sis"
                      value={edicao.produto}
                      onChange={(e) => setEdicao({ ...edicao, produto: e.target.value })}
                      className="h-9 rounded-md border bg-background px-3 text-sm"
                    >
                      {sistemas.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.nome}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="ck-nome">Nome da variável</Label>
                    <Input
                      id="ck-nome"
                      list="ck-nomes"
                      required
                      autoComplete="off"
                      value={edicao.chave}
                      onChange={(e) => setEdicao({ ...edicao, chave: e.target.value.toUpperCase() })}
                      placeholder="STRIPE_SECRET_KEY"
                      className="font-mono"
                    />
                    <datalist id="ck-nomes">
                      {NOMES.map((n) => (
                        <option key={n} value={n} />
                      ))}
                    </datalist>
                  </div>
                </>
              )}
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="ck-valor">Valor</Label>
                <Textarea
                  id="ck-valor"
                  required
                  autoComplete="off"
                  spellCheck={false}
                  rows={3}
                  value={valorNovo}
                  onChange={(e) => setValorNovo(e.target.value)}
                  className="break-all font-mono text-[13px]"
                />
              </div>
            </form>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setEdicao(null)}>
              Cancelar
            </Button>
            <Button type="submit" form="form-chave" disabled={gravando}>
              {gravando && <Loader2 className="size-4 animate-spin" />} Guardar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!apagar} onOpenChange={(v) => !v && setApagar(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Apagar {apagar && rotulo(apagar.chave)}?</DialogTitle>
            <DialogDescription>
              Sai do cofre e não dá para desfazer. A chave continua valendo no serviço: para cancelar de verdade,
              revogue lá.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setApagar(null)}>
              Manter
            </Button>
            <Button variant="destructive" onClick={confirmarApagar}>
              Apagar do cofre
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
