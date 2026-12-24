/** Tipos e contas da vitrine. Os dados chegam prontos do Portal e do Trilho (ver sincronia/). */
export type Plano = { nome: string; mensal?: number; anual?: number; vitalicio?: number; teste?: number };
export type Estado = {
  ambiente: string | null;
  estagio: string | null;
  hospedagem: string | null;
  online: boolean | null;
  ms: number | null;
  em: string | null;
  up24: number | null;
  up7: number | null;
  up30: number | null;
  ssl: string | null;
  nota: number | null;
  barras: [number, number | null][];
  dias: [string, number, number | null][];
};
export type Sistema = {
  slug: string;
  nome: string;
  descricao: string;
  frase: string;
  area: string;
  url: string;
  host: string;
  icone: string | null;
  previa: string | null;
  recursos: string[];
  planos: Plano[];
  convite: boolean;
  destaque: boolean;
  vistos: number;
  ordem: number;
  estado: Estado;
};

const VAZIO: Estado = {
  ambiente: null,
  estagio: null,
  hospedagem: null,
  online: null,
  ms: null,
  em: null,
  up24: null,
  up7: null,
  up30: null,
  ssl: null,
  nota: null,
  barras: [],
  dias: [],
};

export const COLUNAS_VITRINE =
  "slug,name,description,category,domain,vercel_url,image_url,views,sort_order,social" as const;

// biome-ignore lint/suspicious/noExplicitAny: linha crua do Supabase, sem tipos gerados neste projeto
export function paraSistema(p: any): Sistema {
  const s = p.social ?? {};
  const url = p.vercel_url || `https://${p.domain}`;
  return {
    slug: p.slug,
    nome: p.name,
    descricao: s.vitrine_description || p.description || "",
    frase: s.vitrine_tagline || "",
    area: p.category || "Outros",
    url,
    host: url.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, ""),
    icone: p.image_url ?? null,
    previa: s.shot_url ?? null,
    recursos: Array.isArray(s.features) ? s.features : [],
    planos: Array.isArray(s.planos) ? s.planos : [],
    convite: !!s.convite,
    destaque: !!s.vitrine_featured,
    vistos: Number(p.views) || 0,
    ordem: Number(p.sort_order) || 0,
    estado: { ...VAZIO, ...(s.portal ?? {}) },
  };
}

export const reais = (v: number) =>
  new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: Number.isInteger(v) ? 0 : 2,
  }).format(v);
export const porcento = (v: number | null, casas = 1) =>
  v == null ? "sem dado" : `${v.toLocaleString("pt-BR", { maximumFractionDigits: casas })}%`;

export type Ciclo = "mensal" | "anual";
/** Menor preço por mês. No ciclo anual, o valor do ano dividido por 12. */
export function menorPreco(s: Sistema, ciclo: Ciclo): number | null {
  const v = s.planos
    .map((p) => (ciclo === "anual" ? (p.anual ? p.anual / 12 : null) : (p.mensal ?? null)))
    .filter((x): x is number => x != null && x > 0);
  return v.length ? Math.round(Math.min(...v) * 100) / 100 : null;
}

export const diasSSL = (s: Sistema, agora: number) =>
  s.estado.ssl ? Math.floor((new Date(s.estado.ssl).getTime() - agora) / 86_400_000) : null;

export function haQuanto(iso: string | null, agora: number) {
  if (!iso) return "";
  const min = Math.max(0, Math.round((agora - new Date(iso).getTime()) / 60_000));
  if (min < 1) return "agora";
  if (min < 60) return `há ${min} min`;
  const h = Math.round(min / 60);
  return h < 48 ? `há ${h} h` : `há ${Math.round(h / 24)} dias`;
}

export const ORDENS = {
  destaque: "Destaques primeiro",
  nome: "Nome, de A a Z",
  preco: "Menor preço",
  rapido: "Resposta mais rápida",
  nota: "Maior nota técnica",
  vistos: "Mais vistos",
} as const;
export type Ordem = keyof typeof ORDENS;

export function ordenar(l: Sistema[], o: Ordem, ciclo: Ciclo) {
  const fim = Number.POSITIVE_INFINITY;
  const nome = (a: Sistema, b: Sistema) => a.nome.localeCompare(b.nome, "pt-BR");
  const regra: Record<Ordem, (a: Sistema, b: Sistema) => number> = {
    destaque: (a, b) => a.ordem - b.ordem,
    nome,
    preco: (a, b) => (menorPreco(a, ciclo) ?? fim) - (menorPreco(b, ciclo) ?? fim) || 0,
    rapido: (a, b) => (a.estado.ms ?? fim) - (b.estado.ms ?? fim) || 0,
    nota: (a, b) => (b.estado.nota ?? -1) - (a.estado.nota ?? -1),
    vistos: (a, b) => b.vistos - a.vistos,
  };
  return [...l].sort((a, b) => regra[o](a, b) || nome(a, b));
}

/** Busca sem acento, por todas as palavras digitadas. */
const plano = (t: string) =>
  t
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
export function combina(s: Sistema, busca: string) {
  const texto = plano([s.nome, s.descricao, s.frase, s.area, s.host, ...s.recursos].join(" "));
  return plano(busca)
    .split(/\s+/)
    .every((x) => texto.includes(x));
}
