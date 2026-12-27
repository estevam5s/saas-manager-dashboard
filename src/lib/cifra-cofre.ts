// biome-ignore lint/correctness/noUndeclaredDependencies: "server-only" vem junto com o Next
import "server-only";

import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

/**
 * Cofre cifrado no banco (AES-256-GCM). A chave é COFRE_KEY, 32 bytes em base64, e só existe no servidor.
 * O formato é enc:v1:<iv>.<etiqueta>.<texto>, o mesmo de scripts/cifrar-cofre.mjs.
 */
const MARCA = "enc:v1:";

function chave() {
  const k = Buffer.from(process.env.COFRE_KEY ?? "", "base64");
  if (k.length !== 32) throw new Error("COFRE_KEY ausente ou inválida no servidor.");
  return k;
}

export const cifrado = (v: string | null | undefined) => Boolean(v?.startsWith(MARCA));

export function cifrar(v: string): string {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", chave(), iv);
  const texto = Buffer.concat([c.update(v, "utf8"), c.final()]);
  return MARCA + [iv, c.getAuthTag(), texto].map((b) => b.toString("base64url")).join(".");
}

/** Valor antigo, ainda sem cifra, passa direto. */
export function decifrar<T extends string | null | undefined>(v: T): T | string {
  if (!v || !cifrado(v)) return v;
  const [iv, etiqueta, texto] = v.slice(MARCA.length).split(".");
  const d = createDecipheriv("aes-256-gcm", chave(), Buffer.from(iv, "base64url"), { authTagLength: 16 });
  d.setAuthTag(Buffer.from(etiqueta, "base64url"));
  return Buffer.concat([d.update(Buffer.from(texto ?? "", "base64url")), d.final()]).toString("utf8");
}

/** Abre a coluna value de linhas vindas do banco. */
export const abrir = <L extends { value: string | null }>(linhas: L[] | null): L[] =>
  (linhas ?? []).map((l) => ({ ...l, value: decifrar(l.value) }));
