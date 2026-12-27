"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { ChevronDown, Lock, MessageCircle, X } from "lucide-react";

import { EV_ABRIR, gravarConsentimento, lerConsentimento } from "@/lib/consentimento";
import { cn } from "@/lib/utils";

// Só o que o site guarda de verdade. Mudou algo no código, mude aqui e em lib/legal.ts (Política de Cookies).
const NECESSARIOS: [string, string, string][] = [
  ["Sessão do login", "Mantém você conectado depois de entrar.", "Até sair"],
  ["Segunda etapa do login", "Prova que o administrador confirmou o código.", "Horas"],
  ["Tema, fonte e menu", "Lembra a aparência que você escolheu.", "Até 1 ano"],
  ["Sua resposta a este aviso", "Evita perguntar de novo a cada visita.", "Até você apagar"],
];
const CHAT: [string, string, string][] = [
  ["Código da conversa", "Liga suas mensagens à mesma conversa no atendimento.", "Até você apagar"],
];

function Itens({ lista }: { lista: [string, string, string][] }) {
  return (
    <ul className="divide-y divide-black/10 border-black/10 border-t text-[13px] dark:divide-white/10 dark:border-white/10">
      {lista.map(([nome, para, tempo]) => (
        <li key={nome} className="grid gap-x-4 gap-y-0.5 py-2.5 sm:grid-cols-[1fr_auto]">
          <span className="font-medium text-neutral-900 dark:text-neutral-100">{nome}</span>
          <span className="text-neutral-500 sm:text-right dark:text-neutral-400">{tempo}</span>
          <span className="text-neutral-600 sm:col-span-2 dark:text-neutral-300">{para}</span>
        </li>
      ))}
    </ul>
  );
}

const BOTAO =
  "min-h-11 rounded-full px-5 font-medium text-sm outline-hidden transition-[background-color,transform] duration-150 active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-[#1f3a5f] focus-visible:ring-offset-2 dark:focus-visible:ring-white";
const CHEIO =
  "bg-neutral-900 text-white hover:bg-neutral-700 dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-200";
const LINHA =
  "border border-black/15 text-neutral-900 hover:bg-black/5 dark:border-white/20 dark:text-neutral-100 dark:hover:bg-white/10";

export function CookieConsent() {
  const caminho = usePathname() || "/";
  const [aviso, setAviso] = useState(false);
  const [chat, setChat] = useState(false);
  const [data, setData] = useState<string | null>(null);
  const painel = useRef<HTMLDialogElement>(null);
  // No painel logado só existem os necessários: não há o que perguntar ali.
  const publico = !caminho.startsWith("/dashboard");

  const abrir = useCallback(() => {
    const c = lerConsentimento();
    setChat(c?.chat ?? false);
    setData(c?.em ?? null);
    if (!painel.current?.open) painel.current?.showModal();
  }, []);

  useEffect(() => {
    window.addEventListener(EV_ABRIR, abrir);
    return () => window.removeEventListener(EV_ABRIR, abrir);
  }, [abrir]);

  useEffect(() => {
    if (!publico || lerConsentimento()) return setAviso(false);
    const t = setTimeout(() => setAviso(true), 700);
    return () => clearTimeout(t);
  }, [publico]);

  const decidir = (v: boolean) => {
    gravarConsentimento(v);
    setAviso(false);
    painel.current?.close();
  };

  return (
    <>
      {aviso && (
        <section
          aria-label="Aviso de cookies"
          className="fade-in slide-in-from-bottom-4 fixed inset-x-3 bottom-3 z-[70] animate-in rounded-[22px] border border-black/10 bg-white p-5 text-neutral-900 shadow-[0_24px_60px_-20px_rgba(0,0,0,0.35)] duration-500 motion-reduce:animate-none sm:inset-x-auto sm:bottom-5 sm:left-5 sm:w-[26rem] dark:border-white/10 dark:bg-neutral-900 dark:text-neutral-100"
        >
          <h2 className="font-semibold text-[17px] tracking-tight">Cookies neste site</h2>
          <p className="mt-1.5 text-[14px] text-neutral-600 leading-relaxed dark:text-neutral-300">
            Usamos os necessários para o site funcionar. O chat de atendimento guarda um código da conversa e só carrega
            se você deixar. Não há anúncio nem rastreio de outras empresas.{" "}
            <Link href="/legal/cookies" className="underline underline-offset-2">
              Política de cookies
            </Link>
          </p>
          <div className="mt-4 grid grid-cols-2 gap-2">
            <button type="button" onClick={() => decidir(false)} className={cn(BOTAO, LINHA)}>
              Só necessários
            </button>
            <button type="button" onClick={() => decidir(true)} className={cn(BOTAO, CHEIO)}>
              Permitir o chat
            </button>
          </div>
          <button
            type="button"
            onClick={abrir}
            className="mt-2 min-h-11 w-full rounded-full text-neutral-600 text-sm underline-offset-2 outline-hidden hover:underline focus-visible:ring-2 focus-visible:ring-[#1f3a5f] dark:text-neutral-300"
          >
            Ver o que é guardado e escolher
          </button>
        </section>
      )}

      <dialog
        ref={painel}
        aria-labelledby="ck-titulo"
        onClick={(e) => e.target === e.currentTarget && painel.current?.close()}
        onKeyDown={() => undefined}
        className="m-auto max-h-[min(44rem,calc(100dvh-1.5rem))] w-[min(36rem,calc(100vw-1.5rem))] overflow-hidden rounded-[22px] border border-black/10 bg-white p-0 text-neutral-900 shadow-2xl backdrop:bg-black/50 dark:border-white/10 dark:bg-neutral-900 dark:text-neutral-100"
      >
        <div className="flex max-h-[inherit] flex-col">
          <header className="flex items-start justify-between gap-4 px-6 pt-6 pb-4">
            <div>
              <h2 id="ck-titulo" className="font-semibold text-xl tracking-tight">
                Preferências de cookies
              </h2>
              <p className="mt-1 text-neutral-600 text-sm dark:text-neutral-300">
                Escolha o que este navegador pode guardar. Dá para mudar quando quiser, no rodapé.
              </p>
            </div>
            <button
              type="button"
              onClick={() => painel.current?.close()}
              aria-label="Fechar sem mudar"
              className="-mt-1 -mr-2 grid size-11 shrink-0 place-items-center rounded-full outline-hidden hover:bg-black/5 focus-visible:ring-2 focus-visible:ring-[#1f3a5f] dark:hover:bg-white/10"
            >
              <X className="size-5" />
            </button>
          </header>

          <div className="space-y-3 overflow-y-auto px-6 pb-4">
            <details className="group rounded-2xl border border-black/10 dark:border-white/10">
              <summary className="flex cursor-pointer list-none items-center gap-3 p-4">
                <Lock className="size-5 shrink-0" aria-hidden />
                <span className="flex-1">
                  <span className="block font-medium">Necessários</span>
                  <span className="block text-[13px] text-neutral-600 dark:text-neutral-300">
                    Login, segurança e aparência. Sem eles o painel não abre.
                  </span>
                </span>
                <span className="text-[13px] text-neutral-500 dark:text-neutral-400">Sempre ligados</span>
                <ChevronDown className="size-4 shrink-0 transition-transform group-open:rotate-180" aria-hidden />
              </summary>
              <div className="px-4 pb-2">
                <Itens lista={NECESSARIOS} />
              </div>
            </details>

            <div className="rounded-2xl border border-black/10 p-4 dark:border-white/10">
              <label className="flex cursor-pointer items-center gap-3">
                <MessageCircle className="size-5 shrink-0" aria-hidden />
                <span className="flex-1">
                  <span className="block font-medium">Chat de atendimento</span>
                  <span className="block text-[13px] text-neutral-600 dark:text-neutral-300">
                    Botão de conversa do site, no nosso próprio servidor. Desligado, o atendimento segue por e-mail.
                  </span>
                </span>
                <input
                  type="checkbox"
                  role="switch"
                  aria-checked={chat}
                  checked={chat}
                  onChange={(e) => setChat(e.target.checked)}
                  className="peer sr-only"
                />
                <span
                  aria-hidden
                  className="relative h-7 w-12 shrink-0 rounded-full bg-neutral-300 transition-colors after:absolute after:top-0.5 after:left-0.5 after:size-6 after:rounded-full after:bg-white after:shadow after:transition-transform peer-checked:bg-emerald-700 peer-checked:after:translate-x-5 peer-focus-visible:ring-2 peer-focus-visible:ring-[#1f3a5f] peer-focus-visible:ring-offset-2 dark:bg-neutral-600"
                />
              </label>
              <div className="mt-3">
                <Itens lista={CHAT} />
              </div>
            </div>

            <p className="text-[13px] text-neutral-600 leading-relaxed dark:text-neutral-300">
              Na página de pagamento, a Stripe grava os cookies dela. Se você entrar com a conta Google, o Google
              também.{" "}
              <Link
                href="/legal/cookies"
                onClick={() => painel.current?.close()}
                className="underline underline-offset-2"
              >
                Política de cookies
              </Link>{" "}
              e{" "}
              <Link
                href="/legal/privacidade"
                onClick={() => painel.current?.close()}
                className="underline underline-offset-2"
              >
                privacidade
              </Link>
              .
            </p>
          </div>

          <footer className="flex flex-wrap items-center gap-2 border-black/10 border-t px-6 py-4 dark:border-white/10">
            <p className="mr-auto text-[13px] text-neutral-500 dark:text-neutral-400">
              {data ? `Escolha de ${new Date(data).toLocaleDateString("pt-BR")}` : "Você ainda não escolheu"}
            </p>
            <button type="button" onClick={() => decidir(false)} className={cn(BOTAO, LINHA)}>
              Só necessários
            </button>
            <button type="button" onClick={() => decidir(chat)} className={cn(BOTAO, CHEIO)}>
              Salvar escolha
            </button>
          </footer>
        </div>
      </dialog>
    </>
  );
}

/** Link do rodapé que reabre as preferências. */
export function LinkCookies({ className }: { className?: string }) {
  return (
    <button type="button" className={className} onClick={() => window.dispatchEvent(new Event(EV_ABRIR))}>
      Preferências de cookies
    </button>
  );
}
