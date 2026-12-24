"use client";

import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { usePathname } from "next/navigation";
import { MessageSquarePlus, X, Send, CheckCircle2, Loader2 } from "lucide-react";

const ACCENT = "#7c3aed";
const TYPES = [{ v: "sugestao", label: "Sugestão" }, { v: "elogio", label: "Elogio" }, { v: "critica", label: "Crítica" }, { v: "bug", label: "Problema" }];
const HIDE_PREFIXES = ["/dashboard","/admin","/settings"];

export function FeedbackWidget() {
  const pathname = usePathname() || "/";
  const hidden = HIDE_PREFIXES.some((p) => pathname === p || pathname.startsWith(p + "/") || pathname.startsWith(p));
  const [open, setOpen] = useState(false);
  const [type, setType] = useState("sugestao");
  const [message, setMessage] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [mounted, setMounted] = useState(false);
  const [show, setShow] = useState(false);
  const [enter, setEnter] = useState(false);
  useEffect(() => {
    setMounted(true);
    let dismissed = false;
    try { dismissed = !!localStorage.getItem("feedback-dismissed"); } catch {}
    if (dismissed) return;
    const t = setTimeout(() => { setShow(true); setTimeout(() => setEnter(true), 60); }, 4000);
    return () => clearTimeout(t);
  }, []);
  if (hidden) return null;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (message.trim().length < 3) return;
    setState("sending");
    try {
      const res = await fetch("/api/feedback", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ type, message, name, email, page: typeof window !== "undefined" ? window.location.pathname : "" }) });
      setState(res.ok ? "done" : "error");
      if (res.ok) { setMessage(""); setName(""); setEmail(""); try { localStorage.setItem("feedback-dismissed", "1"); } catch {} setTimeout(() => { setOpen(false); setState("idle"); setEnter(false); setTimeout(() => setShow(false), 250); }, 1800); }
    } catch { setState("error"); }
  }

  if (!mounted || !show) return null;

  return createPortal(
    <>
      <style>{`@keyframes fb-pop{from{opacity:0;transform:translateY(16px) scale(.96)}to{opacity:1;transform:none}}`}</style>
      <button onClick={() => setOpen(true)} aria-label="Enviar feedback"
        className="group fixed bottom-5 left-5 z-40 inline-flex items-center gap-2 rounded-full px-4 py-3 text-sm font-semibold text-white shadow-lg transition-transform hover:scale-105 active:scale-95" style={{ opacity: enter ? 1 : 0, transform: enter ? "translateY(0)" : "translateY(12px)", transition: "opacity .35s ease, transform .35s ease", background: `linear-gradient(135deg, ${ACCENT}, #a855f7)`, boxShadow: `0 10px 24px ${ACCENT}45` }}>
        <MessageSquarePlus className="h-4 w-4" />
        <span className="max-w-0 overflow-hidden whitespace-nowrap opacity-0 transition-all duration-300 group-hover:max-w-[80px] group-hover:opacity-100">Feedback</span>
      </button>
      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-4 backdrop-blur-sm sm:items-center" onClick={() => state !== "sending" && setOpen(false)}>
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-md overflow-hidden rounded-3xl border border-gray-200 bg-white shadow-2xl dark:border-white/10 dark:bg-gray-950" style={{ animation: "fb-pop .35s cubic-bezier(.16,1,.3,1) both" }}>
            <div className="h-1 w-full" style={{ background: `linear-gradient(90deg, ${ACCENT}, #a855f7)` }} />
            <div className="p-5">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-2xl text-white" style={{ background: `linear-gradient(135deg, ${ACCENT}, #a855f7)` }}><MessageSquarePlus className="h-5 w-5" /></span>
                  <div><h2 className="text-lg font-bold text-gray-900 dark:text-white">Envie seu feedback</h2><p className="text-sm text-gray-500 dark:text-gray-400">Queremos ouvir você.</p></div>
                </div>
                <button onClick={() => setOpen(false)} aria-label="Fechar" className="rounded-lg p-1 text-gray-400 hover:bg-gray-100 dark:hover:bg-white/10"><X className="h-5 w-5" /></button>
              </div>
              {state === "done" ? (
                <div className="flex flex-col items-center gap-2 py-10 text-center"><CheckCircle2 className="h-12 w-12 text-emerald-500" /><p className="font-semibold text-gray-900 dark:text-white">Obrigado pelo seu feedback!</p><p className="text-sm text-gray-500">Sua mensagem foi enviada para a equipe.</p></div>
              ) : (
                <form onSubmit={submit} className="mt-4 space-y-3">
                  <div className="flex flex-wrap gap-2">
                    {TYPES.map((t) => { const active = type === t.v; return (
                      <button type="button" key={t.v} onClick={() => setType(t.v)} className="rounded-full px-3 py-1.5 text-xs font-medium transition-colors" style={active ? { background: ACCENT, color: "#fff" } : { border: "1px solid rgba(148,163,184,.35)", color: "inherit" }}>{t.label}</button>
                    ); })}
                  </div>
                  <textarea value={message} onChange={(e) => setMessage(e.target.value)} required rows={4} placeholder="Escreva sua mensagem..." className="w-full resize-none rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm outline-none dark:border-white/10 dark:bg-gray-900 dark:text-white" />
                  <div className="grid grid-cols-2 gap-2">
                    <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Seu nome (opcional)" className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm outline-none dark:border-white/10 dark:bg-gray-900 dark:text-white" />
                    <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" placeholder="E-mail (opcional)" className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm outline-none dark:border-white/10 dark:bg-gray-900 dark:text-white" />
                  </div>
                  {state === "error" && <p className="text-sm text-red-500">Não foi possível enviar. Tente novamente.</p>}
                  <button type="submit" disabled={state === "sending" || message.trim().length < 3} className="inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white transition-transform hover:scale-[1.02] disabled:opacity-60" style={{ background: `linear-gradient(135deg, ${ACCENT}, #a855f7)` }}>
                    {state === "sending" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />} Enviar feedback
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      )}
    </>,
    document.body,
  );
}
