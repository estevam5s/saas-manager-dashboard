"use client";

import * as React from "react";

import { Moon, SunMedium } from "lucide-react";

/**
 * Toggle de tema autocontido para a vitrine. Escreve no mesmo mecanismo usado
 * pelo ThemeBootScript (cookie + localStorage `theme_mode`) e aplica o atributo
 * `data-theme-mode` no <html>. Não altera o restante da aplicação além da
 * preferência de tema escolhida pelo próprio usuário.
 */
export function ThemeToggle() {
  const [mode, setMode] = React.useState<"light" | "dark">("dark");

  React.useEffect(() => {
    // O tema real é dirigido pela CLASSE .dark no <html> (ver ThemeBootScript).
    setMode(document.documentElement.classList.contains("dark") ? "dark" : "light");
  }, []);

  const toggle = React.useCallback(() => {
    setMode((prev) => {
      const next = prev === "dark" ? "light" : "dark";
      const root = document.documentElement;
      // Aplica o tema do mesmo modo que o ThemeBootScript: classe .dark + atributo + colorScheme.
      root.classList.toggle("dark", next === "dark");
      root.setAttribute("data-theme-mode", next);
      root.style.colorScheme = next;
      try {
        window.localStorage.setItem("theme_mode", next);
        document.cookie = `theme_mode=${next}; path=/; max-age=31536000; samesite=lax`;
      } catch {
        /* ignore */
      }
      return next;
    });
  }, []);

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={mode === "dark" ? "Ativar modo claro" : "Ativar modo escuro"}
      className="bg-card text-muted-foreground hover:text-foreground inline-flex size-9 cursor-pointer items-center justify-center rounded-full border transition-colors"
    >
      {mode === "dark" ? <SunMedium className="size-4" /> : <Moon className="size-4" />}
    </button>
  );
}
