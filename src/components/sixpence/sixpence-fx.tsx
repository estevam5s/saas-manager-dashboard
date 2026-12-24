"use client";

import { useEffect } from "react";

import { usePathname } from "next/navigation";

/**
 * Efeitos do sistema de design Sixpence para todo o painel, sem nenhuma biblioteca:
 *  - luz que acompanha o ponteiro nos painéis e no brilho do botão metálico;
 *  - cartões de uma grade entram em sequência (índice em --sxp-i);
 *  - números dos painéis contam do zero até o valor ao abrir a página.
 * Um único ouvinte de ponteiro (delegação) e nada roda com movimento reduzido.
 */
const NUM = /^([^\d-]*)(-?[\d.]+(?:,\d+)?)(.*)$/;

function parseBR(s: string) {
  // "12.345,67" -> 12345.67 ; "1,234.5" (en) também funciona
  const br = s.includes(",") && s.lastIndexOf(",") > s.lastIndexOf(".");
  const limpo = br ? s.replace(/\./g, "").replace(",", ".") : s.replace(/,/g, "");
  return { valor: Number(limpo), casas: (limpo.split(".")[1] ?? "").length, br };
}

function formatar(v: number, casas: number, br: boolean, original: string) {
  const comMilhar = /[.,]\d{3}(?:[.,]|$)/.test(original);
  const s = v.toLocaleString(br ? "pt-BR" : "en-US", {
    minimumFractionDigits: casas,
    maximumFractionDigits: casas,
    useGrouping: comMilhar,
  });
  return s;
}

function contar(raiz: HTMLElement) {
  const alvos = raiz.querySelectorAll<HTMLElement>('[data-slot="card-title"], .sxp-figure, [data-count]');
  alvos.forEach((el) => {
    if (el.dataset.sxpContado) return;
    el.dataset.sxpContado = "1";
    // só textos curtos e numéricos, mexendo no nó de texto (o React continua dono dele)
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    let no: Text | null = null;
    while (walker.nextNode()) {
      const t = walker.currentNode as Text;
      if (/\d/.test(t.nodeValue ?? "") && (t.nodeValue ?? "").trim().length <= 24) {
        no = t;
        break;
      }
    }
    if (!no) return;
    const original = no.nodeValue ?? "";
    const m = original.trim().match(NUM);
    if (!m) return;
    const { valor, casas, br } = parseBR(m[2]);
    if (!Number.isFinite(valor) || valor === 0) return;
    const ini = performance.now();
    const dur = 900;
    let ultimo = original;
    const passo = (agora: number) => {
      if (!no || no.nodeValue !== ultimo) return; // o React mudou o valor: paramos
      const k = Math.min(1, (agora - ini) / dur);
      const e = 1 - (1 - k) ** 3;
      ultimo = k >= 1 ? original : original.replace(m[2], formatar(valor * e, casas, br, m[2]));
      no.nodeValue = ultimo;
      if (k < 1) requestAnimationFrame(passo);
    };
    requestAnimationFrame(passo);
  });
}

export function SixpenceFx() {
  const pathname = usePathname();

  // luz do ponteiro: uma escuta só, para todos os painéis e botões
  useEffect(() => {
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    let alvo: HTMLElement | null = null;
    let raf = 0;
    let x = 0;
    let y = 0;
    const aplicar = () => {
      raf = 0;
      if (!alvo) return;
      const r = alvo.getBoundingClientRect();
      alvo.style.setProperty("--mx", `${x - r.left}px`);
      alvo.style.setProperty("--my", `${y - r.top}px`);
    };
    const mover = (e: PointerEvent) => {
      const el = (e.target as HTMLElement | null)?.closest?.<HTMLElement>(
        '[data-slot="card"], [data-slot="button"][data-variant="default"], .sxp-metal',
      );
      alvo = el ?? null;
      x = e.clientX;
      y = e.clientY;
      if (alvo && !raf) raf = requestAnimationFrame(aplicar);
    };
    document.addEventListener("pointermove", mover, { passive: true });
    return () => {
      document.removeEventListener("pointermove", mover);
      cancelAnimationFrame(raf);
    };
  }, []);

  // a cada rota: índice dos cartões e contagem dos números
  // biome-ignore lint/correctness/useExhaustiveDependencies: pathname é o gatilho (roda de novo a cada rota)
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const raiz = document.querySelector<HTMLElement>(".sxp-page");
    if (!raiz) return;
    const indexar = () => {
      raiz.querySelectorAll<HTMLElement>('[data-slot="card"]').forEach((c, i) => {
        if (!c.style.getPropertyValue("--sxp-i")) c.style.setProperty("--sxp-i", String(Math.min(i, 10)));
      });
      contar(raiz);
    };
    indexar();
    // conteúdo que chega depois (streaming, dados do cliente)
    const mo = new MutationObserver(() => indexar());
    mo.observe(raiz, { childList: true, subtree: true });
    const fim = setTimeout(() => mo.disconnect(), 6000);
    return () => {
      mo.disconnect();
      clearTimeout(fim);
    };
  }, [pathname]);

  return null;
}
