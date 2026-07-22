"use client";

import { Share2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";

export function ShareButton({ name, slug }: { name: string; slug: string }) {
  const onClick = () => {
    const url = `${window.location.origin}/vitrine/${slug}`;
    if (navigator.share) {
      navigator.share({ title: name, url }).catch(() => {});
      return;
    }
    navigator.clipboard?.writeText(url).then(
      () => toast.success("Link copiado"),
      () => toast.error("Não foi possível copiar"),
    );
  };
  return (
    <Button variant="outline" size="lg" onClick={onClick}>
      <Share2 className="size-4" /> Compartilhar
    </Button>
  );
}
