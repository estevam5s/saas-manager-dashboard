// biome-ignore lint/correctness/noUndeclaredDependencies: "server-only" vem junto com o Next
import "server-only";

/** Lê o serviço "copias" da VPS (vps/backup-noturno/servico): código dos sistemas e lista dos bancos copiados. */
export type CodigoCopia = {
  id: string;
  conta: string;
  nome: string;
  bytes: number;
  arquivos: number;
  em: string | null;
  url: string | null;
  privado: boolean | null;
  descricao: string | null;
  enviado: string | null;
};
export type BancosCopia = {
  dia: string;
  ok: boolean;
  erros: string[];
  em: number;
  guarda_dias: number;
  dias: { dia: string; arquivos: { nome: string; bytes: number }[] }[];
};
export type Copias = { sistemas: CodigoCopia[]; bancos: BancosCopia | null };

const base = () => process.env.BACKUP_API_URL?.trim().replace(/\/$/, "");
const cabecalho = () => ({ Authorization: `Bearer ${process.env.BACKUP_API_TOKEN?.trim() ?? ""}` });

export async function lerCopias(): Promise<{ dados: Copias | null; erro: string | null }> {
  if (!base() || !process.env.BACKUP_API_TOKEN)
    return { dados: null, erro: "Faltam as variáveis BACKUP_API_URL e BACKUP_API_TOKEN na Vercel." };
  try {
    const r = await fetch(`${base()}/api/resumo`, {
      headers: cabecalho(),
      cache: "no-store",
      signal: AbortSignal.timeout(20_000),
    });
    if (r.status === 401) return { dados: null, erro: "A VPS recusou a senha do serviço de cópias." };
    if (!r.ok) return { dados: null, erro: `O serviço de cópias respondeu ${r.status}.` };
    return { dados: (await r.json()) as Copias, erro: null };
  } catch {
    return { dados: null, erro: "O serviço de cópias da VPS não respondeu. Confira o contêiner copias." };
  }
}

export const baixarCopia = (id: string) =>
  fetch(`${base()}/api/baixar?id=${encodeURIComponent(id)}`, { headers: cabecalho(), cache: "no-store" });
