"use client";

import { useEffect, useState } from "react";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";

import {
  Copy,
  Download,
  ExternalLink,
  Lock,
  Pencil,
  Plus,
  RefreshCw,
  ScanSearch,
  Search,
  ShieldAlert,
  ShieldCheck,
  ShieldQuestion,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";

import { Abas, Bloco, Faixas, Grade, Numero, Rosca, Selo, Topo } from "@/components/bento";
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
import { NativeSelect } from "@/components/ui/native-select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { brl, dataBR, n0 } from "@/lib/formatos";
import { FEATURE_MIN_RANK, rankOf } from "@/lib/plan-features";
import { createClient } from "@/lib/supabase/client";

type Product = Record<string, any>;

function SecurityBadge({ security }: { security?: any }) {
  if (!security?.audited) {
    return (
      <span className="text-muted-foreground inline-flex items-center gap-1 text-xs">
        <ShieldQuestion className="size-3.5" /> não auditado
      </span>
    );
  }
  const cfg = {
    ok: { icon: ShieldCheck, c: "#16a34a", label: "seguro" },
    attention: { icon: ShieldAlert, c: "#ca8a04", label: "atenção" },
    critical: { icon: ShieldAlert, c: "#dc2626", label: "crítico" },
    unknown: { icon: ShieldQuestion, c: "#64748b", label: "não abriu" },
  }[(security.status as string) ?? "unknown"] ?? { icon: ShieldQuestion, c: "#64748b", label: "não abriu" };
  const Icon = cfg.icon;
  return (
    <span
      className="inline-flex items-center gap-1 text-xs font-medium"
      style={{ color: cfg.c }}
      title={`${security.summary ?? ""}${security.audited_at ? ` Feita em ${new Date(security.audited_at).toLocaleDateString("pt-BR")}.` : ""}`}
    >
      <Icon className="size-3.5" /> {cfg.label}
      {security.grade && (
        <span
          className="grid size-4 place-items-center rounded text-[9px] font-bold text-white"
          style={{ background: cfg.c }}
        >
          {security.grade}
        </span>
      )}
    </span>
  );
}

const EMPTY: Product = {
  slug: "",
  name: "",
  description: "",
  category: "",
  status: "ativo",
  domain: "",
  vercel_url: "",
  repo_url: "",
  supabase_ref: "",
  supabase_url: "",
  domain_renewal_date: "",
  monthly_price: 0,
  yearly_price: 0,
  lifetime_price: 0,
  clients: 0,
  monthly_revenue: 0,
  monthly_cost: 0,
  social: {},
};

export function ProductsManager({
  products,
  planName,
  planSlug,
  saasLimit,
  saasUsed,
  canAddSaas = true,
  isAdmin = false,
}: {
  products: Product[];
  planName?: string;
  planSlug?: string | null;
  saasLimit?: number | null;
  saasUsed?: number;
  canAddSaas?: boolean;
  isAdmin?: boolean;
}) {
  const router = useRouter();
  const supabase = createClient();
  const [refreshing, setRefreshing] = useState(false);
  const [open, setOpen] = useState(false);
  const canCsv = rankOf(planSlug) >= FEATURE_MIN_RANK.csv_export;

  function exportCsv() {
    const cols = ["slug", "name", "category", "status", "clients", "monthly_revenue", "monthly_cost", "monthly_price"];
    const head = cols.join(",");
    const rows = products.map((p) => cols.map((c) => `"${String(p[c] ?? "").replace(/"/g, '""')}"`).join(","));
    const csv = [head, ...rows].join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8;" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `saas-produtos-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("CSV exportado.");
  }

  async function refreshMetrics() {
    setRefreshing(true);
    try {
      const res = await fetch("/api/refresh-metrics", { method: "POST" });
      const data = await res.json();
      if (data.ok) {
        toast.success("Métricas atualizadas (clientes reais de cada SaaS).");
        router.refresh();
      } else {
        toast.error("Não foi possível atualizar", { description: data.error ?? "" });
      }
    } finally {
      setRefreshing(false);
    }
  }

  // Auditoria: primeiro quem nunca foi auditado; com todos em dia, refaz a carteira inteira.
  const pendentes = products.filter((p) => !p.social?.security?.audited && (p.vercel_url || p.domain));
  const [auditoria, setAuditoria] = useState<{ feitos: number; total: number } | null>(null);
  async function auditar() {
    const fila = (pendentes.length ? pendentes : products.filter((p) => p.vercel_url || p.domain)).map((p) => p.slug);
    const total = fila.length;
    const falhas: string[] = [];
    let feitos = 0;
    setAuditoria({ feitos, total });
    await Promise.all(
      Array.from({ length: 3 }, async () => {
        for (let slug = fila.shift(); slug; slug = fila.shift()) {
          const r = await fetch("/api/products/security-audit", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ slug }),
          }).catch(() => null);
          if (!r?.ok) falhas.push(slug);
          setAuditoria({ feitos: ++feitos, total });
        }
      }),
    );
    setAuditoria(null);
    if (falhas.length)
      toast.error(`${falhas.length} de ${total} não foram auditados`, { description: falhas.join(", ") });
    else toast.success(`${total} ${total === 1 ? "sistema auditado" : "sistemas auditados"}.`);
    router.refresh();
  }

  const params = useSearchParams();
  const pediuNovo = params.get("novo") === "1";
  useEffect(() => {
    if (!pediuNovo) return;
    if (canAddSaas) {
      setForm(EMPTY);
      setOpen(true);
    } else toast.error("O limite do seu plano foi atingido.");
    router.replace("/dashboard/products", { scroll: false });
  }, [pediuNovo, canAddSaas, router]);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<Product>(EMPTY);
  const isEdit = Boolean(form.id);

  const set = (k: string, v: any) => setForm((f) => ({ ...f, [k]: v }));
  const setSocial = (k: string, v: string) => setForm((f) => ({ ...f, social: { ...(f.social || {}), [k]: v } }));

  function openNew() {
    setForm(EMPTY);
    setOpen(true);
  }
  function openEdit(p: Product) {
    setForm({ ...EMPTY, ...p, domain_renewal_date: p.domain_renewal_date ?? "", social: p.social ?? {} });
    setOpen(true);
  }

  async function save() {
    if (!form.name || !form.slug) {
      toast.error("Nome e slug são obrigatórios.");
      return;
    }
    setSaving(true);
    try {
      const payload: Product = {
        slug: form.slug,
        name: form.name,
        description: form.description || null,
        category: form.category || null,
        status: form.status,
        domain: form.domain || null,
        vercel_url: form.vercel_url || null,
        repo_url: form.repo_url || null,
        supabase_ref: form.supabase_ref || null,
        supabase_url: form.supabase_url || null,
        domain_renewal_date: form.domain_renewal_date || null,
        monthly_price: Number(form.monthly_price) || 0,
        yearly_price: Number(form.yearly_price) || 0,
        lifetime_price: Number(form.lifetime_price) || 0,
        clients: Number(form.clients) || 0,
        monthly_revenue: Number(form.monthly_revenue) || 0,
        monthly_cost: Number(form.monthly_cost) || 0,
        social: form.social || {},
      };
      const { error } = isEdit
        ? await supabase.from("saas_products").update(payload).eq("id", form.id)
        : await supabase.from("saas_products").insert(payload);
      if (error) {
        toast.error("Erro ao salvar", { description: error.message });
        return;
      }
      toast.success(isEdit ? "Produto atualizado." : "Produto criado.");
      setOpen(false);
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  async function remove(p: Product) {
    if (!confirm(`Remover "${p.name}"? Esta ação não pode ser desfeita.`)) return;
    const { error } = await supabase.from("saas_products").delete().eq("id", p.id);
    if (error) {
      toast.error("Erro ao remover", { description: error.message });
      return;
    }
    toast.success("Produto removido.");
    router.refresh();
  }

  const seg = (p: Product) =>
    p.social?.security?.audited ? ((p.social.security.status as string) ?? "unknown") : "falta";
  const conta = (k: string) => products.filter((p) => seg(p) === k).length;
  const [busca, setBusca] = useState("");
  const [filtro, setFiltro] = useState<"todos" | "atencao" | "falta">("todos");
  const termo = busca.trim().toLowerCase();
  const vistos = products.filter(
    (p) =>
      (!termo ||
        `${p.name} ${p.category ?? ""} ${p.domain ?? ""} ${p.vercel_url ?? ""}`.toLowerCase().includes(termo)) &&
      (filtro === "todos" || (filtro === "falta" ? seg(p) === "falta" : !["ok", "falta"].includes(seg(p)))),
  );
  const soma = (k: string) => products.reduce((t, p) => t + Number(p[k] || 0), 0);
  const areas = [
    ...products.reduce<Map<string, number>>(
      (m, p) => m.set(p.category || "Outros", (m.get(p.category || "Outros") ?? 0) + 1),
      new Map(),
    ),
  ]
    .sort((a, b) => b[1] - a[1])
    .map(([nome, valor]) => ({ nome, valor }));

  return (
    <div className="flex flex-col gap-3">
      <Topo
        titulo="Produtos"
        texto={
          <>
            {products.length} {products.length === 1 ? "sistema" : "sistemas"} na carteira
            {planName &&
              `, plano ${planName}${saasLimit != null ? ` (${saasUsed ?? products.length} de ${saasLimit})` : ", sem limite"}`}
            .
          </>
        }
      >
        {isAdmin && (
          <Button variant="outline" onClick={auditar} disabled={!!auditoria}>
            <ScanSearch className={`size-4 ${auditoria ? "animate-pulse" : ""}`} />{" "}
            {auditoria
              ? `Auditando ${auditoria.feitos}/${auditoria.total}`
              : pendentes.length
                ? `Auditar ${pendentes.length} ${pendentes.length === 1 ? "pendente" : "pendentes"}`
                : "Auditar todos"}
          </Button>
        )}
        <Button variant="outline" onClick={refreshMetrics} disabled={refreshing}>
          <RefreshCw className={`size-4 ${refreshing ? "animate-spin" : ""}`} /> Atualizar métricas
        </Button>
        <Button
          onClick={openNew}
          disabled={!canAddSaas}
          title={!canAddSaas ? "O limite do plano foi atingido" : undefined}
        >
          <Plus className="size-4" /> Novo produto
        </Button>
      </Topo>

      <Grade>
        <Numero
          rotulo="Receita por mês"
          valor={soma("monthly_revenue")}
          formato="brl"
          tom="cor"
          nota="Soma das assinaturas de cada sistema"
        />
        <Numero rotulo="Assinantes" valor={soma("clients")} nota="Quem paga hoje" />
        <Bloco titulo="Segurança" nota="Última auditoria de cada um" className="lg:row-span-2">
          <Rosca
            centro="sistemas"
            dados={[
              { nome: "Seguros", valor: conta("ok"), cor: "var(--bt-cor)" },
              { nome: "Com atenção", valor: conta("attention"), cor: "var(--bt-c4)" },
              { nome: "Críticos", valor: conta("critical"), cor: "var(--destructive)" },
              { nome: "Não abriram", valor: conta("unknown"), cor: "var(--bt-c5)" },
              { nome: "Sem auditoria", valor: conta("falta"), cor: "var(--border)" },
            ]}
          />
        </Bloco>
        <Bloco titulo="Por área" className="lg:row-span-2">
          <Faixas dados={areas} cor="var(--bt-cor2)" limite={7} />
        </Bloco>
        <Bloco
          titulo="Vitrine pública"
          nota="A página que mostra seus sistemas para quem chega de fora."
          className="sm:col-span-2"
        >
          <div className="mt-auto flex flex-wrap gap-2">
            <Button variant="outline" asChild>
              <a href="/vitrine" target="_blank" rel="noopener noreferrer">
                <ExternalLink className="size-4" /> Abrir
              </a>
            </Button>
            <Button
              variant="outline"
              onClick={() => {
                const link = `${window.location.origin}/vitrine`;
                navigator.clipboard.writeText(link).then(
                  () => toast.success("Link da vitrine copiado", { description: link }),
                  () => toast.error("Não foi possível copiar"),
                );
              }}
            >
              <Copy className="size-4" /> Copiar link
            </Button>
            {canCsv ? (
              <Button variant="outline" onClick={exportCsv}>
                <Download className="size-4" /> Exportar CSV
              </Button>
            ) : (
              <Button
                variant="outline"
                asChild
                className="text-muted-foreground"
                title="Disponível a partir do plano Essencial"
              >
                <Link href="/dashboard/billing?upgrade=1">
                  <Lock className="size-4" /> Exportar CSV
                </Link>
              </Button>
            )}
          </div>
        </Bloco>
      </Grade>

      <Bloco
        titulo="Todos os produtos"
        acao={
          <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
            <Abas
              rotulo="Filtrar por segurança"
              valor={filtro}
              aoMudar={setFiltro}
              opcoes={[
                ["todos", "Todos", products.length],
                ["atencao", "Com problema", products.length - conta("ok") - conta("falta")],
                ["falta", "Sem auditoria", conta("falta")],
              ]}
            />
            <div className="relative w-full sm:w-56">
              <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
              <Input
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                placeholder="Buscar produto"
                aria-label="Buscar produto"
                className="pl-9"
              />
            </div>
          </div>
        }
      >
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Produto</TableHead>
                <TableHead>Área</TableHead>
                <TableHead>Situação</TableHead>
                <TableHead>Segurança</TableHead>
                <TableHead className="text-right">Assinantes</TableHead>
                <TableHead className="text-right">Por mês</TableHead>
                <TableHead>Domínio renova em</TableHead>
                <TableHead className="text-right">
                  <span className="sr-only">Ações</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {vistos.map((p) => (
                <TableRow key={p.id}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      {p.image_url ? (
                        // biome-ignore lint/performance/noImgElement: ícone pequeno, já no tamanho certo
                        <img
                          src={p.image_url}
                          alt=""
                          className="size-9 shrink-0 rounded-xl border object-cover"
                          loading="lazy"
                        />
                      ) : (
                        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-muted font-medium text-sm">
                          {p.name?.[0]}
                        </span>
                      )}
                      <div className="min-w-0">
                        <Link href={`/dashboard/products/${p.slug}`} className="font-medium hover:underline">
                          {p.name}
                        </Link>
                        <div className="flex items-center gap-1 text-[13px] text-muted-foreground">
                          <span className="max-w-64 truncate">
                            {(p.domain || p.vercel_url || p.slug).replace(/^https?:\/\//, "")}
                          </span>
                          {p.vercel_url && (
                            <a
                              href={p.vercel_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label={`Abrir ${p.name}`}
                            >
                              <ExternalLink className="size-3" />
                            </a>
                          )}
                        </div>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="text-muted-foreground">{p.category ?? "Outros"}</TableCell>
                  <TableCell>
                    <Selo tom={p.status === "ativo" ? "bom" : "neutro"}>{p.status}</Selo>
                  </TableCell>
                  <TableCell>
                    <SecurityBadge security={p.social?.security} />
                  </TableCell>
                  <TableCell className="text-right font-mono tabular-nums">{n0(p.clients || 0)}</TableCell>
                  <TableCell className="text-right font-mono tabular-nums">
                    {brl(Number(p.monthly_revenue || 0))}
                  </TableCell>
                  <TableCell className="text-muted-foreground">{dataBR(p.domain_renewal_date)}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      <Button size="icon" variant="ghost" onClick={() => openEdit(p)} aria-label={`Editar ${p.name}`}>
                        <Pencil className="size-4" />
                      </Button>
                      <Button size="icon" variant="ghost" onClick={() => remove(p)} aria-label={`Remover ${p.name}`}>
                        <Trash2 className="size-4 text-destructive" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
              {vistos.length === 0 && (
                <TableRow>
                  <TableCell colSpan={8} className="py-10 text-center text-muted-foreground">
                    {products.length
                      ? "Nenhum produto com esse filtro."
                      : "Nenhum produto ainda. Comece por Novo produto."}
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </Bloco>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{isEdit ? "Editar produto" : "Novo produto"}</DialogTitle>
            <DialogDescription>Informações completas do SaaS.</DialogDescription>
          </DialogHeader>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field label="Nome*">
              <Input value={form.name} onChange={(e) => set("name", e.target.value)} />
            </Field>
            <Field label="Slug*">
              <Input value={form.slug} onChange={(e) => set("slug", e.target.value)} placeholder="meu-saas" />
            </Field>
            <Field label="Categoria">
              <Input
                value={form.category ?? ""}
                onChange={(e) => set("category", e.target.value)}
                placeholder="Educação, CRM…"
              />
            </Field>
            <Field label="Status">
              <NativeSelect className="w-full" value={form.status} onChange={(e) => set("status", e.target.value)}>
                <option value="ativo">Ativo</option>
                <option value="beta">Beta</option>
                <option value="desenvolvimento">Desenvolvimento</option>
                <option value="pausado">Pausado</option>
              </NativeSelect>
            </Field>
            <Field label="Descrição" full>
              <Textarea value={form.description ?? ""} onChange={(e) => set("description", e.target.value)} rows={2} />
            </Field>
            <Field label="Domínio">
              <Input
                value={form.domain ?? ""}
                onChange={(e) => set("domain", e.target.value)}
                placeholder="meu-saas.com.br"
              />
            </Field>
            <Field label="Renovação do domínio">
              <Input
                type="date"
                value={form.domain_renewal_date ?? ""}
                onChange={(e) => set("domain_renewal_date", e.target.value)}
              />
            </Field>
            <Field label="URL Vercel">
              <Input value={form.vercel_url ?? ""} onChange={(e) => set("vercel_url", e.target.value)} />
            </Field>
            <Field label="Repositório (GitHub)">
              <Input value={form.repo_url ?? ""} onChange={(e) => set("repo_url", e.target.value)} />
            </Field>
            <Field label="Supabase ref">
              <Input value={form.supabase_ref ?? ""} onChange={(e) => set("supabase_ref", e.target.value)} />
            </Field>
            <Field label="Supabase URL">
              <Input value={form.supabase_url ?? ""} onChange={(e) => set("supabase_url", e.target.value)} />
            </Field>
            <Field label="Preço mensal (R$)">
              <Input
                type="number"
                step="0.01"
                value={form.monthly_price}
                onChange={(e) => set("monthly_price", e.target.value)}
              />
            </Field>
            <Field label="Preço anual (R$)">
              <Input
                type="number"
                step="0.01"
                value={form.yearly_price}
                onChange={(e) => set("yearly_price", e.target.value)}
              />
            </Field>
            <Field label="Vitalício (R$)">
              <Input
                type="number"
                step="0.01"
                value={form.lifetime_price}
                onChange={(e) => set("lifetime_price", e.target.value)}
              />
            </Field>
            <Field label="Clientes">
              <Input type="number" value={form.clients} onChange={(e) => set("clients", e.target.value)} />
            </Field>
            <Field label="Receita mensal (R$)">
              <Input
                type="number"
                step="0.01"
                value={form.monthly_revenue}
                onChange={(e) => set("monthly_revenue", e.target.value)}
              />
            </Field>
            <Field label="Custo mensal (R$)">
              <Input
                type="number"
                step="0.01"
                value={form.monthly_cost}
                onChange={(e) => set("monthly_cost", e.target.value)}
              />
            </Field>
            <Field label="Instagram">
              <Input value={form.social?.instagram ?? ""} onChange={(e) => setSocial("instagram", e.target.value)} />
            </Field>
            <Field label="LinkedIn">
              <Input value={form.social?.linkedin ?? ""} onChange={(e) => setSocial("linkedin", e.target.value)} />
            </Field>
            <Field label="Funcionalidades (uma por linha)" full>
              <Textarea
                rows={4}
                placeholder={"CRM jurídico\nGestão de processos\nIA para petições"}
                value={(form.social?.features ?? []).join("\n")}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    social: {
                      ...(f.social || {}),
                      features: e.target.value
                        .split("\n")
                        .map((s) => s.trim())
                        .filter(Boolean),
                    },
                  }))
                }
              />
            </Field>

            {/* ---- Vitrine pública (textos de marketing, separados dos dados internos) ---- */}
            <div className="bg-muted/40 mt-1 rounded-lg border p-3 sm:col-span-2">
              <p className="mb-2 text-xs font-medium">Vitrine pública (opcional, vale no lugar dos textos internos)</p>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Field label="Tagline (chamada curta)" full>
                  <Input
                    value={form.social?.vitrine_tagline ?? ""}
                    onChange={(e) => setSocial("vitrine_tagline", e.target.value)}
                    placeholder="O jeito mais rápido de clonar sites"
                  />
                </Field>
                <Field label="Descrição de marketing" full>
                  <Textarea
                    rows={2}
                    value={form.social?.vitrine_description ?? ""}
                    onChange={(e) => setSocial("vitrine_description", e.target.value)}
                    placeholder="Texto persuasivo para os clientes…"
                  />
                </Field>
                <Field label="Rótulo de preço (ex.: 'A partir de R$29/mês')">
                  <Input
                    value={form.social?.vitrine_price ?? ""}
                    onChange={(e) => setSocial("vitrine_price", e.target.value)}
                    placeholder="A partir de R$29/mês"
                  />
                </Field>
                <Field label="Destaque na vitrine">
                  <NativeSelect
                    className="w-full"
                    value={form.social?.vitrine_featured ? "1" : "0"}
                    onChange={(e) => setSocial("vitrine_featured", e.target.value === "1" ? "1" : "")}
                  >
                    <option value="0">Não</option>
                    <option value="1">Sim (aparece primeiro)</option>
                  </NativeSelect>
                </Field>
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)} disabled={saving}>
              Cancelar
            </Button>
            <Button onClick={save} disabled={saving}>
              {saving ? "Salvando…" : isEdit ? "Salvar alterações" : "Criar produto"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Field({ label, children, full }: { label: string; children: React.ReactNode; full?: boolean }) {
  return (
    <div className={`flex flex-col gap-1.5 ${full ? "sm:col-span-2" : ""}`}>
      <Label className="text-xs">{label}</Label>
      {children}
    </div>
  );
}
