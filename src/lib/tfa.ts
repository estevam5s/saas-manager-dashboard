export const APP_NAME = process.env.NEXT_PUBLIC_APP_NAME || "Saastra";

// A conferência do código fica no servidor (src/lib/segundo-fator.ts e /api/2fa). Aqui só o pedido feito pela tela.
type Resposta = { liberado?: boolean; desafio?: string; erro?: string };

async function chamar(corpo: object): Promise<Resposta> {
  try {
    const r = await fetch("/api/2fa", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(corpo),
    });
    return (await r.json()) as Resposta;
  } catch {
    return { erro: "Sem conexão. Tente de novo." };
  }
}

export const pedirCodigo = () => chamar({});
export const conferirCodigo = (desafio: string, codigo: string) => chamar({ desafio, codigo });
export const esquecerSegundoFator = () => fetch("/api/2fa", { method: "DELETE" }).catch(() => null);
