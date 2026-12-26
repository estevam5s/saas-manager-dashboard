import type { User } from "@supabase/supabase-js";

import { ehAdmin } from "@/lib/papel";

// Segundo fator conferido no servidor. Depois do código do Telegram, o servidor assina uma prova presa à conta e com
// prazo; o middleware e a API do admin só liberam com ela. No navegador vai em cookie HttpOnly; na CLI, no cabeçalho.
// WebCrypto porque o middleware roda fora do Node. Trocar a chave do Supabase só obriga a pedir o código de novo.
export const COOKIE_2FA = "saastra-2fa";
export const CABECALHO_2FA = "x-prova-2fa";
export const VALIDADE_2FA_S = 60 * 60 * 12;

const GATEWAY = process.env.NEXT_PUBLIC_TFA_GATEWAY || "https://secsaas-gateway.vercel.app";
const APP = process.env.NEXT_PUBLIC_APP_NAME || "Saastra";
const txt = new TextEncoder();

const b64url = (b: ArrayBuffer) =>
  btoa(String.fromCharCode(...new Uint8Array(b)))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");

async function chave(uso: "sign" | "verify") {
  const base = process.env.SUPABASE_SERVICE_ROLE;
  if (!base) return null;
  const cru = await crypto.subtle.digest("SHA-256", txt.encode(`saastra:segundo-fator:v1:${base}`));
  return crypto.subtle.importKey("raw", cru, { name: "HMAC", hash: "SHA-256" }, false, [uso]);
}

export async function criarProva(userId: string, agora = Date.now()): Promise<string> {
  const k = await chave("sign");
  if (!k) throw new Error("SUPABASE_SERVICE_ROLE ausente: não dá para assinar o segundo fator.");
  const corpo = `${userId}.${agora + VALIDADE_2FA_S * 1000}`;
  return `${corpo}.${b64url(await crypto.subtle.sign("HMAC", k, txt.encode(corpo)))}`;
}

export async function provaValida(prova: string | null | undefined, userId: string, agora = Date.now()) {
  const [id, exp, sig, sobra] = (prova ?? "").split(".");
  if (!id || !exp || !sig || sobra !== undefined || id !== userId || !/^\d+$/.test(exp) || Number(exp) <= agora)
    return false;
  const k = await chave("verify");
  if (!k) return false;
  try {
    const bytes = Uint8Array.from(atob(sig.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
    return await crypto.subtle.verify("HMAC", k, bytes, txt.encode(`${id}.${exp}`));
  } catch {
    return false;
  }
}

/** true quando a conta é de administrador e a prova do segundo fator falta, venceu ou não confere. */
export async function faltaSegundoFator(user: Pick<User, "id" | "app_metadata">, prova: string | null | undefined) {
  return ehAdmin(user) && !(await provaValida(prova, user.id));
}

type Resposta = { ok?: boolean; error?: string; challenge?: string; proof?: string };
async function gateway(rota: string, corpo: object): Promise<Resposta> {
  try {
    const r = await fetch(`${GATEWAY}/api/${rota}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(corpo),
      signal: AbortSignal.timeout(12_000),
    });
    return (await r.json()) as Resposta;
  } catch {
    return { ok: false, error: "network" };
  }
}

export async function pedirCodigo(email: string): Promise<{ desafio?: string; erro?: string }> {
  const r = await gateway("request-otp", { app: APP, email });
  if (r.ok && r.challenge) return { desafio: r.challenge };
  if (r.error === "not_allowed")
    return { erro: "Este e-mail ainda não está ligado ao Telegram que recebe os códigos." };
  if (r.error === "rate_limited") return { erro: "Muitos pedidos de código. Espere 15 minutos." };
  return { erro: "Não foi possível enviar o código agora. Tente de novo em instantes." };
}

/** Confere o código no gateway e exige que o desafio seja deste sistema e desta conta. */
export async function conferirCodigo(email: string, desafio: string, codigo: string): Promise<boolean> {
  if (!/^\d{6}$/.test(codigo) || desafio.length > 2000) return false;
  const r = await gateway("verify-otp", { challenge: desafio, code: codigo });
  if (!r.ok || !r.proof) return false;
  try {
    // A resposta vem direto do gateway, por HTTPS; aqui só se lê para quem ela foi emitida.
    const bruto = atob(r.proof.split(".")[0].replace(/-/g, "+").replace(/_/g, "/"));
    const p = JSON.parse(new TextDecoder().decode(Uint8Array.from(bruto, (c) => c.charCodeAt(0))));
    return p.kind === "2fa" && p.app === APP.slice(0, 40) && p.email === email.trim().toLowerCase();
  } catch {
    return false;
  }
}
