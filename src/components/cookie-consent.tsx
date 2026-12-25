"use client";

import { useEffect, useState } from "react";

import Link from "next/link";

import { Cookie, ShieldCheck, X } from "lucide-react";

const KEY = "saastra-cookie-consent";
const ACCENT = "#1f3a5f";

export function CookieConsent() {
  const [show, setShow] = useState(false);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    try {
      if (!localStorage.getItem(KEY)) {
        const t = setTimeout(() => setShow(true), 600);
        return () => clearTimeout(t);
      }
    } catch {
      /* ignore */
    }
  }, []);

  const decide = (v: "accepted" | "essential") => {
    try {
      localStorage.setItem(KEY, v);
    } catch {
      /* ignore */
    }
    setLeaving(true);
    setTimeout(() => setShow(false), 260);
  };

  if (!show) return null;

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-[9998] flex justify-center p-3 sm:p-5">
      <style>{`@keyframes cc-in{from{opacity:0;transform:translateY(24px) scale(.98)}to{opacity:1;transform:none}}@keyframes cc-out{to{opacity:0;transform:translateY(24px) scale(.98)}}`}</style>
      <div
        role="dialog"
        aria-label="Aviso de cookies"
        className="pointer-events-auto relative w-full max-w-xl overflow-hidden rounded-3xl border border-gray-200/80 bg-white/90 shadow-2xl shadow-black/10 backdrop-blur-xl dark:border-white/10 dark:bg-gray-950/90"
        style={{
          animation: leaving
            ? "cc-out .26s cubic-bezier(.4,0,1,1) forwards"
            : "cc-in .5s cubic-bezier(.16,1,.3,1) both",
        }}
      >
        <div className="h-1 w-full" style={{ background: `linear-gradient(90deg, ${ACCENT}, #3b5f8a)` }} />
        <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:gap-5">
          <span
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-white"
            style={{ background: `linear-gradient(135deg, ${ACCENT}, #3b5f8a)`, boxShadow: `0 8px 20px ${ACCENT}40` }}
          >
            <Cookie className="h-6 w-6" />
          </span>
          <div className="flex-1 text-gray-600 text-sm leading-relaxed dark:text-gray-300">
            <div className="flex items-center gap-2">
              <p className="font-semibold text-[15px] text-gray-900 dark:text-white">
                Nós respeitamos a sua privacidade
              </p>
              <span
                className="rounded-full px-2 py-0.5 font-bold text-[10px] tracking-wide"
                style={{ background: `${ACCENT}18`, color: ACCENT }}
              >
                LGPD
              </span>
            </div>
            <p className="mt-1">
              Usamos cookies para melhorar sua experiência e analisar o uso do site. Você escolhe. Veja a{" "}
              <Link href="/legal/privacidade" className="font-medium hover:underline" style={{ color: ACCENT }}>
                Política de Privacidade
              </Link>{" "}
              e os{" "}
              <Link href="/legal/termos" className="font-medium hover:underline" style={{ color: ACCENT }}>
                Termos de Uso
              </Link>
              .
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2.5 sm:flex-col-reverse sm:items-stretch lg:flex-row">
            <button
              type="button"
              onClick={() => decide("essential")}
              className="rounded-xl border border-gray-200 px-4 py-2.5 font-medium text-gray-600 text-sm transition-colors hover:bg-gray-50 dark:border-white/15 dark:text-gray-300 dark:hover:bg-white/5"
            >
              Só essenciais
            </button>
            <button
              type="button"
              onClick={() => decide("accepted")}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl px-5 py-2.5 font-semibold text-sm text-white shadow-md transition-transform hover:scale-[1.03] active:scale-95"
              style={{ background: `linear-gradient(135deg, ${ACCENT}, #3b5f8a)`, boxShadow: `0 8px 18px ${ACCENT}45` }}
            >
              <ShieldCheck className="h-4 w-4" /> Aceitar todos
            </button>
          </div>
        </div>
        <button
          type="button"
          onClick={() => decide("essential")}
          aria-label="Fechar (manter só essenciais)"
          className="absolute top-3 right-3 grid h-7 w-7 place-items-center rounded-full text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-700 dark:hover:bg-white/10"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
