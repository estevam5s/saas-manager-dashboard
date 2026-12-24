import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { createClient } from "@/lib/supabase/server";

import { ContactForm } from "./_components/contact-form";

export default async function Page() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const isAdmin = (user?.app_metadata as any)?.role === "admin";

  // admin vê as mensagens recebidas
  const { data: messages } = isAdmin
    ? await supabase.from("contact_messages").select("*").order("created_at", { ascending: false })
    : { data: null };

  return (
    <div className="@container/main flex flex-col gap-6 md:gap-8">
      <ContactForm defaultEmail={user?.email ?? ""} />

      {isAdmin && (
        <Card>
          <CardHeader>
            <CardTitle>Mensagens recebidas</CardTitle>
            <CardDescription>{messages?.length ?? 0} mensagem(ns)</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            {(messages ?? []).map((m) => (
              <div key={m.id} className="rounded-lg border p-3">
                <div className="flex items-center justify-between">
                  <div className="font-medium">{m.subject || "(sem assunto)"}</div>
                  <Badge variant="outline">{new Date(m.created_at).toLocaleDateString("pt-BR")}</Badge>
                </div>
                <div className="text-muted-foreground text-xs">
                  {m.name || "—"} · {m.email || "—"}
                </div>
                <p className="mt-2 text-sm whitespace-pre-wrap">{m.message}</p>
              </div>
            ))}
            {(messages ?? []).length === 0 && <p className="text-muted-foreground text-sm">Nenhuma mensagem ainda.</p>}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
