"use client";

import Link from "next/link";
import { CheckSquare, FileText, Focus, Orbit, Upload } from "lucide-react";

import { Button } from "@/components/ui/button";

// Ações rápidas funcionais — levam às áreas correspondentes do painel.
const quickActions = [
  { label: "Nova nota", icon: FileText, href: "/dashboard/productivity" },
  { label: "Nova tarefa", icon: CheckSquare, href: "/dashboard/crm" },
  { label: "Novo projeto", icon: Orbit, href: "/dashboard/products" },
  { label: "Nova meta", icon: Focus, href: "/dashboard/finance" },
  { label: "Faturas", icon: Upload, href: "/dashboard/invoice" },
] as const;

export function QuickActions() {
  return (
    <section className="flex flex-col gap-2">
      <h2 className="text-xl tracking-tight">Ações rápidas</h2>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {quickActions.map((action) => (
          <Button key={action.label} asChild variant="outline" className="justify-start">
            <Link href={action.href}>
              <action.icon data-icon="inline-start" />
              {action.label}
            </Link>
          </Button>
        ))}
      </div>
    </section>
  );
}
