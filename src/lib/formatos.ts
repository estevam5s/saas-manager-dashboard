export const n0 = (v: number) => new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 0 }).format(v || 0);
export const n1 = (v: number) => new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 }).format(v || 0);
export const brl = (v: number) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(v || 0);

const FUSO = "America/Sao_Paulo";
/** Data sem hora ("2026-12-31") é o dia mesmo: passar direto em new Date() mostraria a véspera no Brasil. */
export const lerData = (iso: string) =>
  new Date(/^\d{4}-\d{2}-\d{2}$/.test(iso) ? `${iso}T12:00:00-03:00` : iso);
export const dataBR = (iso?: string | null) =>
  iso ? lerData(iso).toLocaleDateString("pt-BR", { timeZone: FUSO }) : "sem data";
export const dataCurta = (iso: string) =>
  lerData(iso).toLocaleDateString("pt-BR", { day: "numeric", month: "short", timeZone: FUSO }).replace(".", "");
export const mesCurto = (ym: string) =>
  lerData(`${ym}-15`).toLocaleDateString("pt-BR", { month: "short", timeZone: FUSO }).replace(".", "");
/** Dia de hoje no Brasil, no formato do banco. */
export const diaSP = (d = new Date()) => d.toLocaleDateString("sv-SE", { timeZone: FUSO });

export const FORMATOS = { n0, n1, brl, pct: (v: number) => `${n1(v)}%`, x: (v: number) => `${n1(v)}x`, mb: (v: number) => (v >= 1024 ? `${n1(v / 1024)} GB` : `${n1(v)} MB`) } as const;
export type Formato = keyof typeof FORMATOS;
