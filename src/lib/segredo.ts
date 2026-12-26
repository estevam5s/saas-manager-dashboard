import { createHash, timingSafeEqual } from "node:crypto";

// Compara segredos sem revelar, pelo tempo de resposta, quantas letras estão certas.
export function igualSeguro(recebido: string | null | undefined, esperado: string | null | undefined): boolean {
  if (!recebido || !esperado) return false;
  const h = (v: string) => createHash("sha256").update(v).digest();
  return timingSafeEqual(h(recebido), h(esperado));
}
