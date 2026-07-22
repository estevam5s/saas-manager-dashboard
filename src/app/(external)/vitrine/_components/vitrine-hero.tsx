"use client";

import * as React from "react";
import { ArrowUpRight, Search, Sparkles } from "lucide-react";

// Hero profissional da vitrine — adaptado do prompt new-hero.md: grid SVG animado,
// pontos flutuantes, gradiente que segue o mouse e headline com revelação palavra a
// palavra. Tema escuro elegante, sobre o fundo da vitrine.
function Word({ children, delay }: { children: React.ReactNode; delay: number }) {
  return (
    <span className="vh-word" style={{ animationDelay: `${delay}ms`, marginRight: "0.28em" }}>
      {children}
    </span>
  );
}

export function VitrineHero({
  badge,
  title,
  onQuickSearch,
  children,
}: {
  badge: string;
  title: React.ReactNode;
  onQuickSearch: () => void;
  children?: React.ReactNode; // stats
}) {
  const gradientRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    const g = gradientRef.current;
    if (!g || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    const onMove = (e: MouseEvent) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        g.style.left = e.clientX - 192 + "px";
        g.style.top = e.clientY - 192 + "px";
        g.style.opacity = "1";
      });
    };
    const onLeave = () => { g.style.opacity = "0"; };
    document.addEventListener("mousemove", onMove);
    document.addEventListener("mouseleave", onLeave);
    return () => { document.removeEventListener("mousemove", onMove); document.removeEventListener("mouseleave", onLeave); cancelAnimationFrame(raf); };
  }, []);

  return (
    <section className="relative isolate overflow-hidden border-b bg-gradient-to-br from-[#0b0b13] via-[#0e0b1a] to-[#120a1e] text-white">
      <style>{`
        @keyframes vh-word { 0% { opacity:0; transform: translateY(14px); filter: blur(6px) } 100% { opacity:1; transform:none; filter:blur(0) } }
        .vh-word { display:inline-block; opacity:0; animation: vh-word .8s cubic-bezier(.2,.7,.2,1) forwards; }
        @keyframes vh-grid { to { stroke-dashoffset: 0 } }
        .vh-line { stroke: rgba(168,130,255,.18); stroke-width:1; stroke-dasharray: 1600; stroke-dashoffset: 1600; animation: vh-grid 2.2s ease forwards; }
        @keyframes vh-dot { 0%,100% { opacity:.25 } 50% { opacity:.9 } }
        .vh-dot { fill: rgba(190,150,255,.7); animation: vh-dot 3.5s ease-in-out infinite; }
        @keyframes vh-float { 0%,100% { transform: translateY(0) } 50% { transform: translateY(-14px) } }
        .vh-float { animation: vh-float 7s ease-in-out infinite; }
        @media (prefers-reduced-motion: reduce) { .vh-word,.vh-line,.vh-dot,.vh-float { animation: none; opacity:1; stroke-dashoffset:0 } }
      `}</style>

      {/* grid + glows */}
      <svg className="pointer-events-none absolute inset-0 size-full opacity-70" aria-hidden>
        <defs>
          <pattern id="vh-grid" width="60" height="60" patternUnits="userSpaceOnUse">
            <path d="M 60 0 L 0 0 0 60" fill="none" stroke="rgba(168,130,255,.06)" strokeWidth="0.5" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#vh-grid)" />
        <line className="vh-line" x1="0" y1="22%" x2="100%" y2="22%" />
        <line className="vh-line" x1="0" y1="80%" x2="100%" y2="80%" style={{ animationDelay: ".4s" }} />
        <line className="vh-line" x1="18%" y1="0" x2="18%" y2="100%" style={{ animationDelay: ".8s" }} />
        <line className="vh-line" x1="82%" y1="0" x2="82%" y2="100%" style={{ animationDelay: "1.2s" }} />
        <circle className="vh-dot" cx="18%" cy="22%" r="2.5" />
        <circle className="vh-dot" cx="82%" cy="22%" r="2.5" style={{ animationDelay: ".6s" }} />
        <circle className="vh-dot" cx="18%" cy="80%" r="2.5" style={{ animationDelay: "1s" }} />
        <circle className="vh-dot" cx="82%" cy="80%" r="2.5" style={{ animationDelay: "1.4s" }} />
      </svg>
      <div className="pointer-events-none absolute -top-24 right-0 size-96 rounded-full bg-violet-600/20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 left-0 size-80 rounded-full bg-fuchsia-500/15 blur-3xl" />
      <div ref={gradientRef} className="pointer-events-none absolute size-96 rounded-full opacity-0 blur-[120px] transition-opacity duration-300" style={{ background: "radial-gradient(circle, rgba(153,86,246,.28), transparent 60%)" }} />

      <div className="relative mx-auto max-w-7xl px-4 py-24 md:py-32">
        <div className="mx-auto max-w-3xl text-center">
          <div className="vh-float mx-auto mb-6 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-1.5 text-sm text-violet-200 backdrop-blur">
            <Sparkles className="size-3.5 text-violet-300" /> {badge}
          </div>

          <h1 className="text-balance text-4xl font-bold leading-[1.05] tracking-tight md:text-6xl">
            {title}
          </h1>

          <p className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-white/70">
            {["Plataformas", "completas", "para", "aumentar", "a", "produtividade,", "automatizar", "processos", "e", "gerir", "o", "seu", "negócio.", "Explore,", "compare", "e", "teste", "cada", "produto", "ao", "vivo."].map((w, i) => (
              <Word key={i} delay={200 + i * 45}>{w}</Word>
            ))}
          </p>

          <div className="mt-9 flex flex-wrap justify-center gap-3">
            <a href="#catalogo" className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-semibold text-[#120a1e] shadow-lg transition-transform hover:scale-[1.02]">
              Explorar produtos <ArrowUpRight className="size-4" />
            </a>
            <a href="#consultor-ia" className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-6 py-3 text-sm font-semibold text-white backdrop-blur transition-colors hover:bg-white/10">
              <Sparkles className="size-4" /> Consultor com IA
            </a>
            <button type="button" onClick={onQuickSearch} className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-6 py-3 text-sm font-semibold text-white backdrop-blur transition-colors hover:bg-white/10">
              <Search className="size-4" /> Busca rápida
            </button>
          </div>
        </div>

        {children && <div className="mx-auto mt-16 max-w-4xl">{children}</div>}
      </div>
    </section>
  );
}
