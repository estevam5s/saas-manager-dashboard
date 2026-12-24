"use client";

import { Share2 } from "lucide-react";

import { copiar } from "./pecas";

export function Compartilhar({ nome }: { nome: string }) {
  const enviar = async () => {
    const url = window.location.href;
    if (navigator.share && matchMedia("(pointer: coarse)").matches) {
      await navigator.share({ title: nome, url }).catch(() => undefined);
      return;
    }
    await copiar(url, "Link copiado");
  };
  return (
    <button type="button" className="vt-bt linha" onClick={enviar}>
      <Share2 /> Compartilhar
    </button>
  );
}
