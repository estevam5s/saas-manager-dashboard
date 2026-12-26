"use client";

import { useEffect, useState } from "react";

import { createClient } from "@/lib/supabase/client";
import { APP_NAME, conferirCodigo, pedirCodigo } from "@/lib/tfa";

// Página dedicada de 2FA (Telegram) para o admin. Autocontida e reutilizável.
export default function TwoFactorPage() {
  const [phase, setPhase] = useState<"loading" | "code" | "error">("loading");
  const [challenge, setChallenge] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  // só caminhos do próprio site
  const pedido = typeof window !== "undefined" ? new URLSearchParams(window.location.search).get("redirect") || "" : "";
  const redirect = /^\/(?![/\\])/.test(pedido) ? pedido : "/dashboard/default";

  useEffect(() => {
    // Quem não é administrador, ou já confirmou, segue direto: é o servidor que diz.
    void pedirCodigo().then((r) => {
      if (r.liberado) window.location.href = redirect;
      else if (r.desafio) {
        setChallenge(r.desafio);
        setPhase("code");
      } else {
        setPhase("error");
        setMsg(r.erro || "Não foi possível enviar o código agora. Recarregue a página para tentar de novo.");
      }
    });
  }, [redirect]);

  const verify = async () => {
    if (code.length !== 6) return;
    setBusy(true);
    const r = await conferirCodigo(challenge, code);
    setBusy(false);
    if (r.liberado) window.location.href = redirect;
    else setMsg(r.erro || "Código inválido ou vencido.");
  };

  const sair = async () => {
    await createClient().auth.signOut();
    window.location.href = "/auth/v1/login";
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "#0b0f17",
        color: "#e5e7eb",
        padding: 16,
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: 380,
          background: "#111827",
          border: "1px solid #1f2937",
          borderRadius: 16,
          padding: 28,
        }}
      >
        <h1 style={{ fontSize: 20, margin: 0 }}>Verificação em duas etapas</h1>
        <p style={{ color: "#9ca3af", fontSize: 14 }}>
          {phase === "loading"
            ? "Enviando código no seu Telegram…"
            : phase === "error"
              ? "O painel só abre depois do código."
              : `Digite o código de 6 dígitos enviado no Telegram (@SecSaaS_Bot) para entrar no ${APP_NAME}.`}
        </p>
        {phase === "code" && (
          <>
            <input
              inputMode="numeric"
              autoComplete="one-time-code"
              aria-label="Código de 6 dígitos"
              maxLength={6}
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
              onKeyDown={(e) => e.key === "Enter" && verify()}
              placeholder="••••••"
              style={{
                width: "100%",
                marginTop: 12,
                padding: "12px",
                textAlign: "center",
                fontSize: 24,
                letterSpacing: "0.5em",
                background: "#0b0f17",
                border: "1px solid #374151",
                borderRadius: 10,
                color: "#fff",
              }}
            />
            <button
              type="button"
              onClick={verify}
              disabled={busy || code.length !== 6}
              style={{
                width: "100%",
                marginTop: 14,
                padding: "12px",
                background: "#2563eb",
                color: "#fff",
                border: "none",
                borderRadius: 10,
                fontWeight: 600,
                cursor: "pointer",
                opacity: busy || code.length !== 6 ? 0.5 : 1,
              }}
            >
              {busy ? "Validando…" : "Entrar com segurança"}
            </button>
          </>
        )}
        {msg && (
          <p role="alert" style={{ color: "#f87171", fontSize: 13, marginTop: 10 }}>
            {msg}
          </p>
        )}
        <button
          type="button"
          onClick={sair}
          style={{
            marginTop: 16,
            background: "none",
            border: "none",
            color: "#9ca3af",
            fontSize: 13,
            textDecoration: "underline",
            cursor: "pointer",
          }}
        >
          Sair e usar outra conta
        </button>
      </div>
    </div>
  );
}
