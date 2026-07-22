"use client";

import * as React from "react";

import Link from "next/link";
import { useRouter } from "next/navigation";

import { AnimatePresence, motion, useInView } from "framer-motion";
import {
  ArrowUpRight,
  Boxes,
  Check,
  Command as CommandIcon,
  ExternalLink,
  Eye,
  Heart,
  LayoutGrid,
  Rows3,
  RefreshCw,
  Search,
  Share2,
  Sparkles,
  Star,
  TrendingUp,
  Users,
  X,
  Zap,
} from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

import { AiRecommender } from "./ai-recommender";
import { SiteShot } from "./site-shot";
import { ThemeToggle } from "./theme-toggle";
import { UpcomingSaas } from "./upcoming-saas";
import { VitrineFooter } from "./vitrine-footer";
import { VitrineHero } from "./vitrine-hero";
import {
  type BadgeKey,
  BADGE_META,
  brl,
  categoryMeta,
  FILTERS,
  isFree,
  num,
  type Product,
  productBadges,
  productDesc,
  productUrl,
  popularThreshold,
  type SortKey,
  SORTS,
  sortProducts,
} from "./vitrine-data";

/* ---------------------------------- hooks --------------------------------- */

function useCountUp(target: number, durationMs = 1400) {
  const ref = React.useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "-40px" });
  const [value, setValue] = React.useState(0);

  React.useEffect(() => {
    if (!inView) return;
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / durationMs);
      const eased = 1 - Math.pow(1 - t, 3);
      setValue(Math.round(target * eased));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [inView, target, durationMs]);

  return { ref, value };
}

function useFavorites() {
  const [favs, setFavs] = React.useState<Set<string>>(new Set());
  React.useEffect(() => {
    try {
      const raw = window.localStorage.getItem("vitrine_favs");
      if (raw) setFavs(new Set(JSON.parse(raw) as string[]));
    } catch {
      /* ignore */
    }
  }, []);
  const toggle = React.useCallback((slug: string) => {
    setFavs((prev) => {
      const next = new Set(prev);
      if (next.has(slug)) next.delete(slug);
      else next.add(slug);
      try {
        window.localStorage.setItem("vitrine_favs", JSON.stringify([...next]));
      } catch {
        /* ignore */
      }
      return next;
    });
  }, []);
  return { favs, toggle };
}

function shareProduct(p: Product) {
  const url = typeof window !== "undefined" ? `${window.location.origin}/vitrine/${p.slug}` : `/vitrine/${p.slug}`;
  if (typeof navigator !== "undefined" && navigator.share) {
    navigator.share({ title: p.name, text: productDesc(p), url }).catch(() => {});
    return;
  }
  navigator.clipboard?.writeText(url).then(
    () => toast.success("Link copiado para a área de transferência"),
    () => toast.error("Não foi possível copiar o link"),
  );
}

/* --------------------------------- counter -------------------------------- */

function Stat({ value, suffix, label, icon: Icon }: { value: number; suffix?: string; label: string; icon: React.ElementType }) {
  const { ref, value: v } = useCountUp(value);
  return (
    <div className="bg-card/60 flex flex-col items-center gap-1 rounded-2xl border p-5 text-center backdrop-blur">
      <Icon className="text-primary mb-1 size-5" />
      <span ref={ref} className="text-3xl font-bold tracking-tight tabular-nums md:text-4xl">
        {v.toLocaleString("pt-BR")}
        {suffix}
      </span>
      <span className="text-muted-foreground text-xs">{label}</span>
    </div>
  );
}

/* ---------------------------------- card ---------------------------------- */

function ProductCard({
  p,
  popThreshold,
  fav,
  onFav,
}: {
  p: Product;
  popThreshold: number;
  fav: boolean;
  onFav: (slug: string) => void;
}) {
  const url = productUrl(p);
  const badges = productBadges(p, popThreshold).slice(0, 3);
  const tagline = p.social?.vitrine_tagline;

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.35, ease: "easeOut" }}
      className="group bg-card hover:border-primary/40 hover:shadow-primary/5 relative flex flex-col overflow-hidden rounded-2xl border transition-all duration-300 hover:-translate-y-1 hover:shadow-xl"
    >
      {/* preview */}
      <div className="bg-muted relative aspect-[16/10] overflow-hidden border-b">
        <SiteShot
          url={url}
          name={p.name}
          shot={p.social?.shot_url}
          logo={p.image_url}
          v={p.social?.shot_v}
          w={900}
          h={560}
          className="size-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
        />
        {/* badges */}
        <div className="absolute left-3 top-3 z-10 flex flex-wrap gap-1.5">
          {badges.map((b) => (
            <span
              key={b}
              className={cn("inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold backdrop-blur", BADGE_META[b].className)}
            >
              {b === "destaque" && <Star className="size-2.5 fill-current" />}
              {BADGE_META[b].label}
            </span>
          ))}
        </div>
        {p.image_url && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={p.image_url}
            alt=""
            className="bg-background absolute bottom-3 left-3 size-10 rounded-lg border object-contain p-1 shadow"
          />
        )}
        {/* hover overlay actions */}
        <div className="absolute inset-0 z-10 flex items-end justify-center gap-2 bg-gradient-to-t from-black/70 via-black/10 to-transparent p-4 opacity-0 transition-opacity duration-300 group-hover:opacity-100">
          <Link
            href={`/vitrine/${p.slug}`}
            className="bg-background text-foreground hover:bg-background/90 inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold shadow"
          >
            <Eye className="size-3.5" /> Ver produto
          </Link>
          {url && (
            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className="bg-primary text-primary-foreground inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold shadow"
            >
              <Zap className="size-3.5" /> Testar
            </a>
          )}
        </div>
      </div>

      {/* body */}
      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h3 className="truncate font-semibold">{p.name}</h3>
            {tagline && <p className="text-primary mt-0.5 truncate text-xs font-medium">{tagline}</p>}
          </div>
          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              aria-label={fav ? "Remover dos favoritos" : "Favoritar"}
              onClick={() => onFav(p.slug)}
              className={cn(
                "hover:bg-muted inline-flex size-7 cursor-pointer items-center justify-center rounded-full border transition-colors",
                fav ? "border-rose-500/40 text-rose-500" : "text-muted-foreground",
              )}
            >
              <Heart className={cn("size-3.5", fav && "fill-current")} />
            </button>
            <button
              type="button"
              aria-label="Compartilhar"
              onClick={() => shareProduct(p)}
              className="text-muted-foreground hover:bg-muted hover:text-foreground inline-flex size-7 cursor-pointer items-center justify-center rounded-full border transition-colors"
            >
              <Share2 className="size-3.5" />
            </button>
          </div>
        </div>

        <p className="text-muted-foreground mt-2 line-clamp-2 flex-1 text-sm">{productDesc(p)}</p>

        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          {p.category && (
            <Badge variant="secondary" className="text-[10px]">
              {p.category}
            </Badge>
          )}
          {isFree(p) ? (
            <span className="rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[11px] text-emerald-500">
              Gratuito
            </span>
          ) : (
            <span className="bg-muted/40 rounded-md border px-2 py-0.5 text-[11px]">
              a partir de <b>{brl(num(p.monthly_price))}</b>/mês
            </span>
          )}
        </div>

        <div className="mt-4 flex items-center justify-between border-t pt-3">
          <span className="text-muted-foreground inline-flex items-center gap-3 text-[11px]">
            {num(p.views) > 0 && (
              <span className="inline-flex items-center gap-1">
                <Eye className="size-3" /> {num(p.views).toLocaleString("pt-BR")}
              </span>
            )}
            {num(p.clients) > 0 && (
              <span className="inline-flex items-center gap-1">
                <Users className="size-3" /> {num(p.clients).toLocaleString("pt-BR")}
              </span>
            )}
            <span className={cn("inline-flex items-center gap-1", p.status === "ativo" && "text-emerald-500")}>
              <span className={cn("size-1.5 rounded-full", p.status === "ativo" ? "bg-emerald-500" : "bg-muted-foreground")} />
              {p.status === "ativo" ? "no ar" : p.status}
            </span>
          </span>
          <Link href={`/vitrine/${p.slug}`} className="text-primary inline-flex items-center gap-1 text-sm font-medium group-hover:underline">
            Ver mais <ArrowUpRight className="size-3.5" />
          </Link>
        </div>
      </div>
    </motion.div>
  );
}

/* ------------------------------- experience ------------------------------- */

export type VitrineOwner = { kind: "public" | "admin" | "user"; label: string };

export function VitrineExperience({ products, owner }: { products: Product[]; owner?: VitrineOwner }) {
  const router = useRouter();
  const { favs, toggle: onFav } = useFavorites();

  const [q, setQ] = React.useState("");
  const [cat, setCat] = React.useState("Todos");
  const [tipo, setTipo] = React.useState<"Todos" | "Pago" | "Gratuito">("Todos");
  const [active, setActive] = React.useState<Set<BadgeKey>>(new Set());
  const [sort, setSort] = React.useState<SortKey>("popular");
  const [onlyFavs, setOnlyFavs] = React.useState(false);
  const [refreshing, setRefreshing] = React.useState(false);

  // Atualiza a vitrine: re-escaneia SEO/desempenho ao vivo e força prévias novas (mshots).
  const refreshVitrine = async () => {
    setRefreshing(true);
    try {
      await fetch("/api/vitrine/refresh", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
      window.location.reload();
    } catch {
      setRefreshing(false);
    }
  };
  const [dense, setDense] = React.useState(false);
  const [cmdOpen, setCmdOpen] = React.useState(false);

  const popThreshold = React.useMemo(() => popularThreshold(products), [products]);

  const categories = React.useMemo(
    () => ["Todos", ...Array.from(new Set(products.map((p) => p.category).filter(Boolean) as string[]))],
    [products],
  );

  const categoryCounts = React.useMemo(() => {
    const m = new Map<string, number>();
    for (const p of products) if (p.category) m.set(p.category, (m.get(p.category) ?? 0) + 1);
    return m;
  }, [products]);

  // CTRL+K
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCmdOpen((v) => !v);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const filtered = React.useMemo(() => {
    const term = q.trim().toLowerCase();
    const isFree = (p: (typeof products)[number]) =>
      num(p.monthly_price) === 0 && num(p.yearly_price) === 0 && num(p.lifetime_price) === 0;
    const list = products.filter((p) => {
      if (cat !== "Todos" && p.category !== cat) return false;
      if (tipo === "Pago" && isFree(p)) return false;
      if (tipo === "Gratuito" && !isFree(p)) return false;
      if (onlyFavs && !favs.has(p.slug)) return false;
      if (active.size > 0) {
        const badges = new Set(productBadges(p, popThreshold));
        for (const f of active) if (!badges.has(f)) return false;
      }
      if (term) {
        const hay = [p.name, productDesc(p), p.category, ...(p.social?.features ?? [])].join(" ").toLowerCase();
        if (!hay.includes(term)) return false;
      }
      return true;
    });
    return sortProducts(list, sort);
  }, [products, q, cat, tipo, active, onlyFavs, favs, sort, popThreshold]);

  const tipoCounts = React.useMemo(() => {
    let pago = 0, gratuito = 0;
    for (const p of products) {
      if (num(p.monthly_price) === 0 && num(p.yearly_price) === 0 && num(p.lifetime_price) === 0) gratuito++;
      else pago++;
    }
    return { pago, gratuito };
  }, [products]);

  const totalViews = React.useMemo(() => products.reduce((s, p) => s + num(p.views), 0), [products]);
  const totalClients = React.useMemo(() => products.reduce((s, p) => s + num(p.clients), 0), [products]);

  const toggleFilter = (k: BadgeKey) =>
    setActive((prev) => {
      const next = new Set(prev);
      if (next.has(k)) next.delete(k);
      else next.add(k);
      return next;
    });

  const resetAll = () => {
    setQ("");
    setCat("Todos");
    setTipo("Todos");
    setActive(new Set());
    setOnlyFavs(false);
  };

  // O Hero tem fundo sempre escuro; usar um gradiente violeta fixo garante contraste
  // (o antigo text-primary podia resolver para uma cor escura e sumir no fundo).
  const accent = "bg-gradient-to-r from-violet-400 via-fuchsia-400 to-violet-400 bg-clip-text text-transparent";
  const heading =
    owner?.kind === "admin" ? (
      <>
        Todos os <span className={accent}>SaaS</span>
      </>
    ) : owner?.kind === "user" ? (
      <>
        Os SaaS de <span className={accent}>{owner.label}</span>
      </>
    ) : (
      <>
        Um ecossistema de <span className={accent}>Sistemas SaaS</span>
      </>
    );

  return (
    <main className="text-foreground min-h-screen bg-background">
      {/* top bar */}
      <div className="sticky top-0 z-30 border-b bg-background/80 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3">
          <Link href="/vitrine" className="flex items-center gap-2 font-semibold">
            <span className="bg-primary/15 text-primary inline-flex size-7 items-center justify-center rounded-lg">
              <Boxes className="size-4" />
            </span>
            Vitrine SaaS
          </Link>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setCmdOpen(true)}
              className="text-muted-foreground hover:text-foreground bg-card hidden items-center gap-2 rounded-full border px-3 py-1.5 text-xs sm:inline-flex"
            >
              <Search className="size-3.5" /> Buscar
              <kbd className="bg-muted ml-1 inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[10px]">
                <CommandIcon className="size-2.5" />K
              </kbd>
            </button>
            <button
              type="button"
              onClick={refreshVitrine}
              disabled={refreshing}
              title="Atualizar prévias e dados dos SaaS"
              className="text-muted-foreground hover:text-foreground bg-card inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs disabled:opacity-60"
            >
              <RefreshCw className={`size-3.5 ${refreshing ? "animate-spin" : ""}`} />
              <span className="hidden sm:inline">{refreshing ? "Atualizando…" : "Atualizar"}</span>
            </button>
            <ThemeToggle />
          </div>
        </div>
      </div>

      {/* HERO (novo, profissional) */}
      <VitrineHero
        badge={owner?.kind === "user" ? `Vitrine de @${owner.label}` : owner?.kind === "admin" ? "Catálogo administrativo" : "Marketplace de produtos SaaS"}
        title={heading}
        onQuickSearch={() => setCmdOpen(true)}
      >
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4 [&>div]:border-white/10 [&>div]:bg-white/5 [&_.text-muted-foreground]:text-white/60 [&_.text-primary]:text-violet-300">
          <Stat value={products.length} label="Produtos SaaS" icon={Boxes} />
          <Stat value={categories.length - 1} label="Categorias" icon={LayoutGridStat} />
          <Stat value={totalViews} label="Visualizações" icon={Eye} />
          <Stat value={totalClients > 0 ? totalClients : 99} suffix={totalClients > 0 ? "" : "%"} label={totalClients > 0 ? "Clientes ativos" : "Uptime"} icon={TrendingUp} />
        </div>
      </VitrineHero>

      {/* CONSULTOR IA — analisa a dor e recomenda os SaaS ideais com preço */}
      <div id="consultor-ia" className="scroll-mt-20">
        <AiRecommender />
      </div>

      {/* CATEGORIAS */}
      {categories.length > 1 && (
        <section className="mx-auto max-w-7xl px-4 py-12">
          <h2 className="mb-6 text-center text-2xl font-bold tracking-tight">Explore por categoria</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {categories
              .filter((c) => c !== "Todos")
              .map((c) => {
                const meta = categoryMeta(c);
                const Icon = meta.icon;
                const selected = cat === c;
                return (
                  <button
                    key={c}
                    type="button"
                    onClick={() => {
                      setCat(selected ? "Todos" : c);
                      document.getElementById("catalogo")?.scrollIntoView({ behavior: "smooth" });
                    }}
                    className={cn(
                      "group bg-card hover:border-primary/40 flex items-center gap-3 rounded-2xl border p-4 text-left transition-all hover:-translate-y-0.5 hover:shadow-md",
                      selected && "border-primary ring-primary/20 ring-2",
                    )}
                  >
                    <span className="bg-primary/10 text-primary inline-flex size-10 shrink-0 items-center justify-center rounded-xl">
                      <Icon className="size-5" />
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate font-semibold">{c}</span>
                      <span className="text-muted-foreground block truncate text-xs">
                        {categoryCounts.get(c) ?? 0} {(categoryCounts.get(c) ?? 0) === 1 ? "sistema" : "sistemas"} · {meta.blurb}
                      </span>
                    </span>
                  </button>
                );
              })}
          </div>
        </section>
      )}

      {/* CATÁLOGO */}
      <section id="catalogo" className="mx-auto max-w-[1600px] scroll-mt-20 px-4 pb-20 sm:px-6 lg:px-10">
        {/* toolbar */}
        <div className="bg-background/80 sticky top-[57px] z-20 -mx-4 mb-6 border-b px-4 py-4 backdrop-blur">
          <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-3 md:flex-row md:items-center">
              <div className="relative flex-1">
                <Search className="text-muted-foreground absolute left-3 top-1/2 size-4 -translate-y-1/2" />
                <input
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="Buscar por nome, categoria, descrição ou funcionalidade…"
                  className="border-input bg-card focus:border-primary h-11 w-full rounded-full border pl-10 pr-9 text-sm outline-none transition-colors"
                />
                {q && (
                  <button
                    type="button"
                    onClick={() => setQ("")}
                    className="text-muted-foreground hover:text-foreground absolute right-3 top-1/2 -translate-y-1/2"
                    aria-label="Limpar busca"
                  >
                    <X className="size-4" />
                  </button>
                )}
              </div>
              <div className="flex items-center gap-2">
                <Select value={sort} onValueChange={(v) => setSort(v as SortKey)}>
                  <SelectTrigger className="h-11 w-[180px] rounded-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {SORTS.map((s) => (
                      <SelectItem key={s.key} value={s.key}>
                        {s.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <button
                  type="button"
                  onClick={() => setOnlyFavs((v) => !v)}
                  aria-pressed={onlyFavs}
                  className={cn(
                    "inline-flex size-11 items-center justify-center rounded-full border transition-colors",
                    onlyFavs ? "border-rose-500/40 bg-rose-500/10 text-rose-500" : "bg-card text-muted-foreground hover:text-foreground",
                  )}
                  aria-label="Mostrar apenas favoritos"
                >
                  <Heart className={cn("size-4", onlyFavs && "fill-current")} />
                </button>
                <div className="bg-card hidden items-center rounded-full border p-1 sm:flex">
                  <button
                    type="button"
                    onClick={() => setDense(false)}
                    className={cn("inline-flex size-8 items-center justify-center rounded-full", !dense && "bg-primary text-primary-foreground")}
                    aria-label="Visualização confortável"
                  >
                    <LayoutGrid className="size-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDense(true)}
                    className={cn("inline-flex size-8 items-center justify-center rounded-full", dense && "bg-primary text-primary-foreground")}
                    aria-label="Visualização compacta"
                  >
                    <Rows3 className="size-3.5" />
                  </button>
                </div>
              </div>
            </div>

            {/* categoria: Pago / Gratuito */}
            <div className="flex flex-wrap items-center gap-2">
              {(["Todos", "Pago", "Gratuito"] as const).map((t) => {
                const on = tipo === t;
                const count = t === "Todos" ? products.length : t === "Pago" ? tipoCounts.pago : tipoCounts.gratuito;
                return (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setTipo(t)}
                    className={cn(
                      "inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-4 py-1.5 text-sm font-semibold transition-colors",
                      on ? "bg-primary text-primary-foreground border-primary" : "bg-card text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {t}
                    <span className={cn("rounded-full px-1.5 text-[11px]", on ? "bg-primary-foreground/20" : "bg-muted")}>{count}</span>
                  </button>
                );
              })}
            </div>

            {/* feature filters (combináveis) */}
            <div className="flex flex-wrap items-center gap-2">
              {FILTERS.map((f) => {
                const on = active.has(f.key);
                return (
                  <button
                    key={f.key}
                    type="button"
                    onClick={() => toggleFilter(f.key)}
                    className={cn(
                      "inline-flex cursor-pointer items-center gap-1 rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                      on ? "bg-primary text-primary-foreground border-primary" : "bg-card text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {on && <Check className="size-3" />}
                    {f.label}
                  </button>
                );
              })}
              {(q || cat !== "Todos" || tipo !== "Todos" || active.size > 0 || onlyFavs) && (
                <button
                  type="button"
                  onClick={resetAll}
                  className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs"
                >
                  <X className="size-3" /> Limpar filtros
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="text-muted-foreground mb-5 text-sm">
          {filtered.length} {filtered.length === 1 ? "produto encontrado" : "produtos encontrados"}
          {cat !== "Todos" && ` em ${cat}`}
        </div>

        {filtered.length === 0 ? (
          <div className="bg-card flex flex-col items-center gap-3 rounded-2xl border py-20 text-center">
            <Boxes className="text-muted-foreground size-10" />
            <p className="font-medium">Nenhum produto encontrado</p>
            <p className="text-muted-foreground text-sm">Tente ajustar a busca ou remover alguns filtros.</p>
            <button type="button" onClick={resetAll} className="text-primary mt-1 text-sm font-medium hover:underline">
              Limpar filtros
            </button>
          </div>
        ) : (
          <motion.div
            layout
            className={cn(
              "grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4",
              dense ? "2xl:grid-cols-6" : "2xl:grid-cols-5",
            )}
          >
            <AnimatePresence mode="popLayout">
              {filtered.map((p) => (
                <ProductCard key={p.slug} p={p} popThreshold={popThreshold} fav={favs.has(p.slug)} onFav={onFav} />
              ))}
            </AnimatePresence>
          </motion.div>
        )}
      </section>

      {/* EM BREVE — SaaS futuros projetados por IA (5/dia) */}
      <UpcomingSaas />

      {/* FOOTER (estilo Footer.png) */}
      <VitrineFooter />

      {/* CTRL+K */}
      <CommandDialog open={cmdOpen} onOpenChange={setCmdOpen}>
        <CommandInput placeholder="Buscar produtos e categorias…" />
        <CommandList>
          <CommandEmpty>Nenhum resultado.</CommandEmpty>
          <CommandGroup heading="Produtos">
            {products.slice(0, 50).map((p) => (
              <CommandItem
                key={p.slug}
                value={`${p.name} ${p.category ?? ""}`}
                onSelect={() => {
                  setCmdOpen(false);
                  router.push(`/vitrine/${p.slug}`);
                }}
              >
                <Boxes className="size-4" />
                <span>{p.name}</span>
                {p.category && <span className="text-muted-foreground ml-auto text-xs">{p.category}</span>}
              </CommandItem>
            ))}
          </CommandGroup>
          <CommandGroup heading="Categorias">
            {categories
              .filter((c) => c !== "Todos")
              .map((c) => (
                <CommandItem
                  key={c}
                  value={`categoria ${c}`}
                  onSelect={() => {
                    setCmdOpen(false);
                    setCat(c);
                    document.getElementById("catalogo")?.scrollIntoView({ behavior: "smooth" });
                  }}
                >
                  <Sparkles className="size-4" />
                  <span>{c}</span>
                  <span className="text-muted-foreground ml-auto text-xs">{categoryCounts.get(c) ?? 0}</span>
                </CommandItem>
              ))}
          </CommandGroup>
        </CommandList>
      </CommandDialog>
    </main>
  );
}


// alias para o ícone de categorias na seção de stats (evita import não usado em runtime)
function LayoutGridStat(props: React.ComponentProps<typeof LayoutGrid>) {
  return <LayoutGrid {...props} />;
}
