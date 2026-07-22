"use client";

import { useState } from "react";

import { Globe } from "lucide-react";

// Screenshot da landing page via thum.io (mais confiável que o mshots do WordPress,
// que passou a devolver 403 para vários domínios). `v` (versão) muda quando o admin
// clica em "Atualizar vitrine" e força uma captura nova (cache-bust no alvo).
function shotUrl(url: string, w: number, h: number, v?: string | number) {
  const target = url + (url.includes("?") ? "&" : "?") + "vitrine=1" + (v ? `&cb=${encodeURIComponent(String(v))}` : "");
  return `https://image.thum.io/get/width/${w}/crop/${h}/wait/2/noanimate/${target}`;
}

export function SiteShot({
  url,
  name,
  shot,
  className,
  w = 1200,
  h = 720,
  v,
}: {
  url: string | null;
  name: string;
  // screenshot pré-capturado e hospedado no nosso storage (preferencial — evita rate-limit de terceiros)
  shot?: string | null;
  // aceito por compatibilidade com os chamadores; a prévia usa sempre o screenshot da landing.
  logo?: string | null;
  className?: string;
  w?: number;
  h?: number;
  v?: string | number;
}) {
  const [failed, setFailed] = useState(false);
  const src = shot || (url ? shotUrl(url, w, h, v) : null);

  if (!src || failed) {
    return (
      <div
        className={`flex items-center justify-center bg-gradient-to-br from-primary/15 via-muted to-background ${className ?? ""}`}
      >
        <div className="flex flex-col items-center gap-2 text-center">
          <Globe className="text-primary/50 size-10" />
          <span className="text-muted-foreground text-sm font-medium">{name}</span>
        </div>
      </div>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={`Prévia de ${name}`}
      className={className}
      loading="lazy"
      onError={() => setFailed(true)}
    />
  );
}
