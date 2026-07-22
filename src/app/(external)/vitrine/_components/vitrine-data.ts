import {
  Boxes,
  BrainCircuit,
  CalendarClock,
  Cloud,
  Code2,
  DollarSign,
  GraduationCap,
  LayoutDashboard,
  type LucideIcon,
  Megaphone,
  Package,
  Scale,
  ShieldCheck,
  ShoppingCart,
  Users,
} from "lucide-react";

export type Product = {
  slug: string;
  name: string;
  description?: string | null;
  category?: string | null;
  status?: string | null;
  image_url?: string | null;
  domain?: string | null;
  vercel_url?: string | null;
  repo_url?: string | null;
  monthly_price?: number | null;
  yearly_price?: number | null;
  lifetime_price?: number | null;
  clients?: number | null;
  views?: number | null;
  created_at?: string | null;
  social?: {
    features?: string[];
    vitrine_featured?: boolean;
    vitrine_tagline?: string;
    vitrine_description?: string;
    vitrine_price?: string;
    shot_v?: number | string;
    shot_url?: string | null;
  } | null;
};

export const brl = (v: number) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 }).format(v || 0);

export const num = (v: unknown) => Number(v ?? 0) || 0;

export const productUrl = (p: Product) => p.vercel_url || (p.domain ? `https://${p.domain}` : null);

export const productDesc = (p: Product) => p.social?.vitrine_description || p.description || "";

export const isFree = (p: Product) => num(p.monthly_price) === 0 && num(p.yearly_price) === 0 && num(p.lifetime_price) === 0;

export const isNew = (p: Product) => {
  if (!p.created_at) return false;
  const days = (Date.now() - new Date(p.created_at).getTime()) / 86_400_000;
  return days >= 0 && days <= 30;
};

const AI_RE = /\b(ia|a\.i|ai|intelig|gpt|llm|machine learning|chatbot)\b/i;
export const isAI = (p: Product) => {
  const haystack = [p.category, p.name, productDesc(p), ...(p.social?.features ?? [])].join(" ").toLowerCase();
  return AI_RE.test(haystack);
};

export const priceLabel = (p: Product) =>
  p.social?.vitrine_price || (num(p.monthly_price) > 0 ? `a partir de ${brl(num(p.monthly_price))}/mês` : "Gratuito");

/** Limiar de "popular": metade dos produtos com mais visualizações, ou clientes ativos. */
export function popularThreshold(products: Product[]) {
  const views = products.map((p) => num(p.views)).sort((a, b) => a - b);
  if (views.length === 0) return Infinity;
  const median = views[Math.floor(views.length / 2)];
  return Math.max(median, 1);
}

export type BadgeKey = "destaque" | "novo" | "popular" | "ia" | "gratuito" | "premium" | "opensource";

export function productBadges(p: Product, popThreshold: number): BadgeKey[] {
  const out: BadgeKey[] = [];
  if (p.social?.vitrine_featured) out.push("destaque");
  if (isNew(p)) out.push("novo");
  if (num(p.views) >= popThreshold && num(p.views) > 0) out.push("popular");
  else if (num(p.clients) > 0) out.push("popular");
  if (isAI(p)) out.push("ia");
  if (isFree(p)) out.push("gratuito");
  else out.push("premium");
  if (p.repo_url) out.push("opensource");
  return out;
}

export const BADGE_META: Record<BadgeKey, { label: string; className: string }> = {
  destaque: { label: "Destaque", className: "bg-primary text-primary-foreground border-transparent" },
  novo: { label: "Novo", className: "bg-sky-500/15 text-sky-500 border-sky-500/30" },
  popular: { label: "Popular", className: "bg-amber-500/15 text-amber-500 border-amber-500/30" },
  ia: { label: "IA", className: "bg-fuchsia-500/15 text-fuchsia-500 border-fuchsia-500/30" },
  gratuito: { label: "Gratuito", className: "bg-emerald-500/15 text-emerald-500 border-emerald-500/30" },
  premium: { label: "Premium", className: "bg-violet-500/15 text-violet-500 border-violet-500/30" },
  opensource: { label: "Open Source", className: "bg-muted text-muted-foreground border-border" },
};

/** Filtros que o usuário pode combinar (multi-seleção, semântica AND). */
export const FILTERS: { key: BadgeKey; label: string }[] = [
  { key: "destaque", label: "Destaque" },
  { key: "gratuito", label: "Gratuito" },
  { key: "premium", label: "Premium" },
  { key: "ia", label: "IA" },
  { key: "popular", label: "Popular" },
  { key: "novo", label: "Novo" },
  { key: "opensource", label: "Open Source" },
];

export type SortKey = "popular" | "recent" | "alpha" | "price";
export const SORTS: { key: SortKey; label: string }[] = [
  { key: "popular", label: "Mais populares" },
  { key: "recent", label: "Mais recentes" },
  { key: "alpha", label: "Ordem alfabética" },
  { key: "price", label: "Menor preço" },
];

export function sortProducts(list: Product[], sort: SortKey): Product[] {
  const arr = [...list];
  switch (sort) {
    case "popular":
      return arr.sort((a, b) => num(b.views) - num(a.views) || num(b.clients) - num(a.clients));
    case "recent":
      return arr.sort((a, b) => new Date(b.created_at ?? 0).getTime() - new Date(a.created_at ?? 0).getTime());
    case "alpha":
      return arr.sort((a, b) => (a.name ?? "").localeCompare(b.name ?? "", "pt-BR"));
    case "price":
      return arr.sort((a, b) => num(a.monthly_price) - num(b.monthly_price));
    default:
      return arr;
  }
}

/** Ícone + descrição curta por categoria (para os cards de categoria). */
export const CATEGORY_META: Record<string, { icon: LucideIcon; blurb: string }> = {
  "Inteligência Artificial": { icon: BrainCircuit, blurb: "Automação e IA generativa" },
  IA: { icon: BrainCircuit, blurb: "Automação e IA generativa" },
  CRM: { icon: Users, blurb: "Relacionamento e vendas" },
  Marketing: { icon: Megaphone, blurb: "Aquisição e campanhas" },
  Gestão: { icon: LayoutDashboard, blurb: "Operação e produtividade" },
  Financeiro: { icon: DollarSign, blurb: "Caixa, cobrança e DRE" },
  Agendamento: { icon: CalendarClock, blurb: "Reservas e horários" },
  Ecommerce: { icon: ShoppingCart, blurb: "Lojas e pagamentos" },
  "E-commerce": { icon: ShoppingCart, blurb: "Lojas e pagamentos" },
  Educação: { icon: GraduationCap, blurb: "Ensino e cursos" },
  Desenvolvimento: { icon: Code2, blurb: "Ferramentas para devs" },
  Segurança: { icon: ShieldCheck, blurb: "Proteção e compliance" },
  Cloud: { icon: Cloud, blurb: "Infra e serviços" },
  "Jurídico": { icon: Scale, blurb: "Direito e contratos" },
  Utilitários: { icon: Package, blurb: "Ferramentas do dia a dia" },
};

export const categoryMeta = (cat?: string | null) =>
  (cat && CATEGORY_META[cat]) || { icon: Boxes, blurb: "Sistemas SaaS" };
