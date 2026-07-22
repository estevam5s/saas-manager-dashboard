import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { createClient } from "@/lib/supabase/server";

import { KanbanBoard } from "../kanban/_components/kanban-board";
import { SaasCrm } from "./_components/saas-crm";

export const dynamic = "force-dynamic";

export default async function Page() {
  const supabase = await createClient();
  const { data: tasks } = await supabase
    .from("kanban_tasks")
    .select("id,title,description,status")
    .order("created_at", { ascending: true });

  return (
    <div className="@container/main flex flex-col gap-4 md:gap-6">
      <SaasCrm />

      <Card>
        <CardHeader>
          <CardTitle>Pipeline (Kanban)</CardTitle>
          <CardDescription>Arraste os cartões entre as colunas para acompanhar negócios e tarefas do CRM.</CardDescription>
        </CardHeader>
        <CardContent>
          <KanbanBoard initial={(tasks as any) ?? []} />
        </CardContent>
      </Card>
    </div>
  );
}
