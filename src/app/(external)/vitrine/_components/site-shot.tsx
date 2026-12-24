"use client";

import { useState } from "react";

import { Globe } from "lucide-react";

// Prévia do SaaS na vitrine. Preferimos o `shot` (og:image real da landing, hospedado no
// domínio do próprio SaaS ou no nosso storage) — sem depender de screenshot de terceiros
// (thum.io passou a exigir conta paga e devolvia "Image not authorized"). Quando não há
// prévia real, mostramos um cartão limpo com o LOGO do SaaS centralizado (ou o nome).
function isReal(u?: string | null) {
  return !!u && !u.includes("thum.io") && !u.includes("mshots");
}

export function SiteShot({
  url,
  name,
  shot,
  logo,
  className,
  v,
}: {
  url: string | null;
  name: string;
  // og:image / screenshot pré-capturado (preferencial). Se ausente, cai no cartão de marca.
  shot?: string | null;
  // logo do SaaS (mostrado centralizado quando não há prévia real).
  logo?: string | null;
  className?: string;
  w?: number;
  h?: number;
  v?: string | number;
}) {
  const [failed, setFailed] = useState(false);
  const [logoFailed, setLogoFailed] = useState(false);
  const src = isReal(shot) ? shot! : null;

  // Prévia real: preenche o card.
  if (src && !failed) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={src} alt={`Prévia de ${name}`} className={className} loading="lazy" onError={() => setFailed(true)} />
    );
  }

  // Sem prévia: cartão de marca com o logo (ou globo) centralizado.
  const showLogo = isReal(logo) && !logoFailed;
  return (
    <div
      className={`flex items-center justify-center bg-gradient-to-br from-primary/15 via-muted to-background ${className ?? ""}`}
    >
      <div className="flex flex-col items-center gap-3 px-4 text-center">
        {showLogo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={logo!}
            alt={name}
            className="max-h-20 max-w-[60%] object-contain drop-shadow-sm"
            loading="lazy"
            onError={() => setLogoFailed(true)}
          />
        ) : (
          <Globe className="size-10 text-primary/50" />
        )}
        <span className="font-medium text-muted-foreground text-sm">{name}</span>
      </div>
    </div>
  );
}
