/** Escolha de cookies de quem visita. Fica só no navegador. Mudou uma categoria? Suba a versão: o aviso volta. */
export type Consentimento = { v: number; chat: boolean; em: string };

export const VERSAO = 2;
const CHAVE = "saastra-cookies";
export const EV_ABRIR = "cookies:abrir";
export const EV_MUDOU = "cookies:mudou";

export function lerConsentimento(): Consentimento | null {
  try {
    const c = JSON.parse(localStorage.getItem(CHAVE) || "null") as Consentimento | null;
    return c?.v === VERSAO ? c : null;
  } catch {
    return null;
  }
}

export function gravarConsentimento(chat: boolean): void {
  try {
    localStorage.setItem(CHAVE, JSON.stringify({ v: VERSAO, chat, em: new Date().toISOString() }));
    localStorage.removeItem("saastra-cookie-consent");
  } catch {
    /* navegador sem armazenamento: vale só nesta visita */
  }
  window.dispatchEvent(new CustomEvent(EV_MUDOU, { detail: { chat } }));
}
