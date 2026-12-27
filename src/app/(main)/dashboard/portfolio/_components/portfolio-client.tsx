"use client";

import { useMemo, useState } from "react";

import { useRouter } from "next/navigation";

import {
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Star,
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
import { cn } from "@/lib/utils";

export type Projeto = {
  id: string;
  name: string;
  image_url: string | null;
  site_url: string | null;
  repo_url: string | null;
  stack: string[] | null;
  description: string | null;
  category: string | null;
  version: string | null;
  featured: boolean | null;
  stars: number | null;
  status: "ativo" | "privado" | "arquivado";
  updated_at: string | null;
};
type Form = Record<
  "name" | "description" | "site_url" | "repo_url" | "image_url" | "category" | "version" | "stack",
  string
> & { id?: string };
const VAZIO: Form = {
  name: "",
  description: "",
  site_url: "",
  repo_url: "",
  image_url: "",
  category: "",
  version: "",
  stack: "",
};
const POR_VEZ = 48;
const contaDe = (u: string | null) => /github\.com\/([^/]+)/i.exec(u ?? "")?.[1] ?? "sem conta";
const SITUACAO = { ativo: "Na vitrine", privado: "Privado no GitHub", arquivado: "Fora da vitrine" } as const;

async function pedir(url: string, method: string, corpo?: unknown) {
  const r = await fetch(url, {
    method,
    headers: corpo ? { "Content-Type": "application/json" } : undefined,
    body: corpo ? JSON.stringify(corpo) : undefined,
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || "Não deu certo. Tente de novo.");
  return j;
}
const falha = (e: unknown) => toast.error(e instanceof Error ? e.message : "Não deu certo.");

export function PortfolioClient({
  projetos,
  temToken,
  usuario,
}: {
  projetos: Projeto[];
  temToken: boolean;
  usuario: string | null;
}) {
  const router = useRouter();
  const [busca, setBusca] = useState("");
  const [situacao, setSituacao] = useState<"todos" | Projeto["status"]>("ativo");
  const [conta, setConta] = useState("");
  const [lingua, setLingua] = useState("");
  const [ordem, setOrdem] = useState<"recentes" | "nome" | "estrelas">("recentes");
  const [quantos, setQuantos] = useState(POR_VEZ);
  const [ocupado, setOcupado] = useState<string | null>(null);
  const [form, setForm] = useState<Form | null>(null);
  const [importar, setImportar] = useState("");
  const [token, setToken] = useState<string | null>(null);
  const [apagar, setApagar] = useState<Projeto | null>(null);

  const n = (s: Projeto["status"]) => projetos.filter((p) => p.status === s).length;
  const contas = useMemo(() => {
    const m = new Map<string, number>();
    for (const p of projetos) m.set(contaDe(p.repo_url), (m.get(contaDe(p.repo_url)) ?? 0) + 1);
    return [...m].sort((a, b) => b[1] - a[1]);
  }, [projetos]);
  const linguas = useMemo(() => {
    const m = new Map<string, number>();
    for (const p of projetos) if (p.stack?.[0]) m.set(p.stack[0], (m.get(p.stack[0]) ?? 0) + 1);
    return [...m]
      .filter(([, v]) => v > 1)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 30);
  }, [projetos]);
  const lista = useMemo(() => {
    const t = busca.trim().toLowerCase();
    return projetos
      .filter(
        (p) =>
          (situacao === "todos" || p.status === situacao) &&
          (!conta || contaDe(p.repo_url) === conta) &&
          (!lingua || p.stack?.includes(lingua)) &&
          (!t ||
            `${p.name} ${p.description ?? ""} ${p.category ?? ""} ${p.repo_url ?? ""} ${(p.stack ?? []).join(" ")}`
              .toLowerCase()
              .includes(t)),
      )
      .sort((a, b) => {
        if (!!a.featured !== !!b.featured) return a.featured ? -1 : 1;
        if (ordem === "nome") return a.name.localeCompare(b.name, "pt-BR");
        if (ordem === "estrelas") return (b.stars ?? 0) - (a.stars ?? 0);
        return (b.updated_at ?? "").localeCompare(a.updated_at ?? "");
      });
  }, [projetos, busca, situacao, conta, lingua, ordem]);

  async function fazer(nome: string, acao: () => Promise<unknown>) {
    setOcupado(nome);
    try {
      await acao();
      router.refresh();
    } catch (e) {
      falha(e);
    } finally {
      setOcupado(null);
    }
  }
  const sincronizar = () =>
    fazer("sync", async () => {
      const r = await pedir("/api/portfolio/sync-all", "POST");
      toast.success(`${r.total} repositórios lidos do GitHub`, {
        description: `${r.created} novos, ${r.updated} atualizados, ${r.archived} que não existem mais saíram da vitrine.`,
      });
    });
  const mudar = (p: Projeto, campos: Partial<Projeto>) =>
    fazer(p.id, () => pedir("/api/portfolio", "PATCH", { id: p.id, ...campos }));
  const salvar = () =>
    form &&
    fazer("salvar", async () => {
      const corpo = {
        ...form,
        stack: form.stack
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
      };
      await pedir("/api/portfolio", form.id ? "PATCH" : "POST", corpo);
      toast.success(form.id ? "Projeto atualizado." : "Projeto adicionado.");
      setForm(null);
    });
  const trazer = () =>
    fazer("importar", async () => {
      const { project: p, ai } = await pedir("/api/portfolio/import", "POST", { repo_url: importar });
      setForm({
        ...VAZIO,
        name: p.name ?? "",
        description: p.description ?? "",
        site_url: p.site_url ?? "",
        repo_url: p.repo_url ?? "",
        image_url: p.image_url ?? "",
        category: p.category ?? "",
        version: p.version ?? "",
        stack: (p.stack ?? []).join(", "),
      });
      toast.success(
        ai ? "Dados lidos do GitHub e resumidos com IA. Confira antes de salvar." : "Dados lidos do GitHub.",
      );
    });
  const editar = (p: Projeto) =>
    setForm({
      id: p.id,
      name: p.name,
      description: p.description ?? "",
      site_url: p.site_url ?? "",
      repo_url: p.repo_url ?? "",
      image_url: p.image_url ?? "",
      category: p.category ?? "",
      version: p.version ?? "",
      stack: (p.stack ?? []).join(", "),
    });

  const seletor = "h-9 max-w-44 rounded-md border bg-card px-3 text-sm";
  const icone =
    "grid size-9 place-items-center rounded-lg text-muted-foreground outline-hidden hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40";

  return (
    <div className="flex flex-col gap-4">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-semibold text-2xl tracking-tight">Portfólio</h1>
          <p className="mt-1 max-w-prose text-muted-foreground text-sm">
            Os repositórios do GitHub que aparecem na sua página pública. O que você escrever aqui não é apagado pela
            sincronização.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {usuario && (
            <Button asChild variant="outline">
              <a href={`/${usuario}/projetos`} target="_blank" rel="noopener noreferrer">
                <ExternalLink className="size-4" /> Ver página pública
              </a>
            </Button>
          )}
          <Button variant="outline" onClick={sincronizar} disabled={!temToken || !!ocupado}>
            <RefreshCw className={cn("size-4", ocupado === "sync" && "animate-spin")} />
            {ocupado === "sync" ? "Lendo o GitHub" : "Sincronizar com o GitHub"}
          </Button>
          <Button
            onClick={() => {
              setImportar("");
              setForm(VAZIO);
            }}
          >
            <Plus className="size-4" /> Adicionar
          </Button>
        </div>
      </header>

      <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-[22px] border bg-border lg:grid-cols-4">
        {(
          [
            ["Na vitrine", n("ativo")],
            ["Privados, só você vê", n("privado")],
            ["Fora da vitrine", n("arquivado")],
            ["Contas e organizações", contas.length],
          ] as const
        ).map(([k, v]) => (
          <div key={k} className="bg-card p-5">
            <dt className="text-[13px] text-muted-foreground">{k}</dt>
            <dd className="mt-1.5 font-mono font-semibold text-2xl tabular-nums tracking-tight">{v}</dd>
          </div>
        ))}
      </dl>

      {(!temToken || token != null) && (
        <form
          className="flex flex-wrap items-end gap-3 rounded-[22px] border bg-card p-5"
          onSubmit={(e) => {
            e.preventDefault();
            void fazer("token", async () => {
              await pedir("/api/portfolio/github-token", "POST", { token: (token ?? "").trim() });
              setToken(null);
              toast.success("Token guardado. Agora é só sincronizar.");
            });
          }}
        >
          <div className="flex min-w-60 flex-1 flex-col gap-1.5">
            <Label htmlFor="pf-token">Token do GitHub</Label>
            <Input
              id="pf-token"
              type="password"
              autoComplete="off"
              required
              value={token ?? ""}
              onChange={(e) => setToken(e.target.value)}
            />
            <p className="text-[13px] text-muted-foreground">
              Precisa das permissões repo e read:org. Fica no servidor e não volta para a tela.
            </p>
          </div>
          <Button type="submit" disabled={ocupado === "token"}>
            Guardar token
          </Button>
          {temToken && (
            <Button type="button" variant="outline" onClick={() => setToken(null)}>
              Cancelar
            </Button>
          )}
        </form>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative w-full sm:w-72">
          <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <Input
            value={busca}
            onChange={(e) => {
              setBusca(e.target.value);
              setQuantos(POR_VEZ);
            }}
            aria-label="Buscar projeto"
            placeholder="Nome, descrição ou tecnologia"
            className="bg-card pl-9"
          />
        </div>
        <select
          aria-label="Situação"
          value={situacao}
          onChange={(e) => setSituacao(e.target.value as typeof situacao)}
          className={seletor}
        >
          <option value="todos">Todas as situações</option>
          <option value="ativo">Na vitrine</option>
          <option value="privado">Privados</option>
          <option value="arquivado">Fora da vitrine</option>
        </select>
        <select aria-label="Conta" value={conta} onChange={(e) => setConta(e.target.value)} className={seletor}>
          <option value="">Todas as contas</option>
          {contas.map(([c, q]) => (
            <option key={c} value={c}>
              {c} ({q})
            </option>
          ))}
        </select>
        <select aria-label="Tecnologia" value={lingua} onChange={(e) => setLingua(e.target.value)} className={seletor}>
          <option value="">Todas as tecnologias</option>
          {linguas.map(([c, q]) => (
            <option key={c} value={c}>
              {c} ({q})
            </option>
          ))}
        </select>
        <select
          aria-label="Ordem"
          value={ordem}
          onChange={(e) => setOrdem(e.target.value as typeof ordem)}
          className={seletor}
        >
          <option value="recentes">Mais recentes</option>
          <option value="nome">Nome</option>
          <option value="estrelas">Estrelas</option>
        </select>
        <p className="ml-auto text-[13px] text-muted-foreground" aria-live="polite">
          {lista.length} {lista.length === 1 ? "projeto" : "projetos"}
          {temToken && token == null && (
            <button type="button" onClick={() => setToken("")} className="ml-3 underline-offset-2 hover:underline">
              Trocar token
            </button>
          )}
        </p>
      </div>

      <ul className="grid gap-3 md:grid-cols-2 2xl:grid-cols-3">
        {lista.slice(0, quantos).map((p) => (
          <li key={p.id} className="flex min-w-0 flex-col rounded-[22px] border bg-card p-5">
            <div className="flex items-start gap-3">
              <div className="min-w-0 flex-1">
                <h2 className="flex items-center gap-1.5 truncate font-medium">
                  {p.status === "privado" && (
                    <Lock className="size-3.5 shrink-0 text-muted-foreground" aria-label="Privado" />
                  )}
                  <span className="truncate">{p.name}</span>
                </h2>
                <p className="truncate text-[13px] text-muted-foreground">
                  {contaDe(p.repo_url)}
                  {p.category && `, ${p.category}`}
                </p>
              </div>
              {!!p.stars && (
                <span
                  className="flex items-center gap-1 font-mono text-[12px] text-muted-foreground"
                  title="Estrelas no GitHub"
                >
                  <Star className="size-3" aria-hidden /> {p.stars}
                </span>
              )}
            </div>
            <p className="mt-2 line-clamp-3 text-muted-foreground text-sm">{p.description || "Sem descrição."}</p>
            {!!p.stack?.length && (
              <p className="mt-2 truncate font-mono text-[12px] text-muted-foreground">
                {p.stack.slice(0, 6).join(" / ")}
              </p>
            )}
            <div className="mt-auto flex items-center pt-3">
              <span className="mr-auto text-[12px] text-muted-foreground">{SITUACAO[p.status]}</span>
              <button
                type="button"
                className={cn(icone, p.featured && "text-amber-600")}
                disabled={ocupado === p.id}
                aria-pressed={!!p.featured}
                onClick={() => mudar(p, { featured: !p.featured })}
                aria-label={p.featured ? "Tirar do destaque" : "Pôr em destaque"}
                title={p.featured ? "Tirar do destaque" : "Pôr em destaque"}
              >
                <Star className={cn("size-4", p.featured && "fill-current")} />
              </button>
              {p.status !== "privado" && (
                <button
                  type="button"
                  className={icone}
                  disabled={ocupado === p.id}
                  onClick={() => mudar(p, { status: p.status === "ativo" ? "arquivado" : "ativo" })}
                  aria-label={p.status === "ativo" ? "Tirar da vitrine" : "Pôr na vitrine"}
                  title={p.status === "ativo" ? "Tirar da vitrine" : "Pôr na vitrine"}
                >
                  {p.status === "ativo" ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              )}
              {(p.site_url || p.repo_url) && (
                <a
                  className={icone}
                  href={p.site_url || p.repo_url || ""}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Abrir ${p.name}`}
                  title={p.site_url ? "Abrir o site" : "Abrir no GitHub"}
                >
                  <ExternalLink className="size-4" />
                </a>
              )}
              {p.repo_url && (
                <a
                  className={icone}
                  href={`/api/portfolio/download?id=${p.id}`}
                  aria-label={`Baixar ${p.name} em zip`}
                  title="Baixar em zip"
                >
                  <Download className="size-4" />
                </a>
              )}
              <button
                type="button"
                className={icone}
                onClick={() => editar(p)}
                aria-label={`Editar ${p.name}`}
                title="Editar"
              >
                <Pencil className="size-4" />
              </button>
              <button
                type="button"
                className={cn(icone, "hover:text-destructive")}
                onClick={() => setApagar(p)}
                aria-label={`Apagar ${p.name}`}
                title="Apagar"
              >
                <Trash2 className="size-4" />
              </button>
            </div>
          </li>
        ))}
      </ul>
      {lista.length === 0 && (
        <p className="rounded-[22px] border bg-card py-12 text-center text-muted-foreground text-sm">
          {projetos.length
            ? "Nenhum projeto com esses filtros."
            : "Nada aqui ainda. Sincronize com o GitHub para começar."}
        </p>
      )}
      {lista.length > quantos && (
        <Button variant="outline" className="self-center" onClick={() => setQuantos(quantos + POR_VEZ)}>
          Mostrar mais {Math.min(POR_VEZ, lista.length - quantos)}
        </Button>
      )}

      <Dialog open={!!form} onOpenChange={(v) => !v && setForm(null)}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>{form?.id ? "Editar projeto" : "Adicionar projeto"}</DialogTitle>
            <DialogDescription>
              {form?.id
                ? "Estes textos aparecem na página pública."
                : "Cole o endereço do repositório para preencher sozinho, ou escreva à mão."}
            </DialogDescription>
          </DialogHeader>
          {form && !form.id && (
            <div className="flex items-end gap-2">
              <div className="flex flex-1 flex-col gap-1.5">
                <Label htmlFor="pf-importar">Endereço no GitHub</Label>
                <Input
                  id="pf-importar"
                  value={importar}
                  onChange={(e) => setImportar(e.target.value)}
                  placeholder="https://github.com/conta/repositorio"
                />
              </div>
              <Button type="button" variant="outline" onClick={trazer} disabled={!importar || ocupado === "importar"}>
                {ocupado === "importar" && <Loader2 className="size-4 animate-spin" />} Preencher
              </Button>
            </div>
          )}
          {form && (
            <form
              id="pf-form"
              className="grid gap-3 sm:grid-cols-2"
              onSubmit={(e) => {
                e.preventDefault();
                void salvar();
              }}
            >
              {(
                [
                  ["name", "Nome", true],
                  ["category", "Categoria", false],
                  ["site_url", "Endereço do site", false],
                  ["repo_url", "Endereço do repositório", false],
                  ["image_url", "Endereço da imagem", false],
                  ["version", "Versão", false],
                ] as const
              ).map(([k, nome, obrigatorio]) => (
                <div key={k} className="flex flex-col gap-1.5">
                  <Label htmlFor={`pf-${k}`}>{nome}</Label>
                  <Input
                    id={`pf-${k}`}
                    type={k.endsWith("_url") ? "url" : "text"}
                    required={obrigatorio}
                    value={form[k]}
                    onChange={(e) => setForm({ ...form, [k]: e.target.value })}
                  />
                </div>
              ))}
              <div className="flex flex-col gap-1.5 sm:col-span-2">
                <Label htmlFor="pf-stack">Tecnologias, separadas por vírgula</Label>
                <Input id="pf-stack" value={form.stack} onChange={(e) => setForm({ ...form, stack: e.target.value })} />
              </div>
              <div className="flex flex-col gap-1.5 sm:col-span-2">
                <Label htmlFor="pf-desc">Descrição</Label>
                <Textarea
                  id="pf-desc"
                  rows={4}
                  maxLength={2000}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                />
              </div>
            </form>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setForm(null)}>
              Cancelar
            </Button>
            <Button type="submit" form="pf-form" disabled={ocupado === "salvar"}>
              Salvar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!apagar} onOpenChange={(v) => !v && setApagar(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Apagar {apagar?.name}?</DialogTitle>
            <DialogDescription>
              Sai só daqui; o repositório no GitHub não muda. Se ele ainda existir, a próxima sincronização traz de
              volta. Para só esconder, use Tirar da vitrine.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setApagar(null)}>
              Manter
            </Button>
            <Button
              variant="destructive"
              onClick={() =>
                apagar &&
                fazer("apagar", async () => {
                  await pedir(`/api/portfolio?id=${apagar.id}`, "DELETE");
                  setApagar(null);
                })
              }
            >
              Apagar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
