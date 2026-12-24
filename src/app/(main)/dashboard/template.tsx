import type { ReactNode } from "react";

// O template remonta a cada troca de rota: a animação de entrada do Sixpence roda de novo.
export default function DashboardTemplate({ children }: { children: ReactNode }) {
  return <div className="sxp-page flex min-h-full flex-col gap-4 md:gap-6 [&>*]:min-w-0">{children}</div>;
}
