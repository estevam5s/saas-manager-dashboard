"use client";

import { useState } from "react";

import { Loader2, Mail, MessageSquare, Send } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { createClient } from "@/lib/supabase/client";

const SUBJECTS = ["Suporte", "Comercial", "Bug / erro", "Sugestão", "Parceria", "Outro"];

export function ContactForm({ defaultEmail }: { defaultEmail?: string }) {
  const supabase = createClient();
  const [name, setName] = useState("");
  const [email, setEmail] = useState(defaultEmail ?? "");
  const [tags, setTags] = useState<string[]>([]);
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);

  const toggleTag = (t: string) => setTags((cur) => (cur.includes(t) ? cur.filter((x) => x !== t) : [...cur, t]));

  async function send() {
    if (!message.trim()) {
      toast.error("Escreva sua mensagem.");
      return;
    }
    setSending(true);
    try {
      const { error } = await supabase.from("contact_messages").insert({
        name: name || null,
        email: email || null,
        subject: tags.join(", ") || null,
        message: message.trim(),
      });
      if (error) {
        toast.error("Erro ao enviar", { description: error.message });
        return;
      }
      toast.success("Mensagem enviada! Responderemos em breve.");
      setMessage("");
      setTags([]);
    } finally {
      setSending(false);
    }
  }

  return (
    <section className="relative overflow-hidden rounded-3xl border bg-gradient-to-br from-emerald-500 via-teal-600 to-slate-900 p-6 text-white md:p-10">
      {/* Bolhas animadas */}
      <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
        {Array.from({ length: 14 }).map((_, i) => (
          <span
            key={i}
            className="contact-bubble absolute rounded-full bg-white/15"
            style={{
              width: `${Math.random() * 22 + 8}px`,
              height: `${Math.random() * 22 + 8}px`,
              left: `${Math.random() * 100}%`,
              top: `${Math.random() * 100}%`,
              animationDelay: `${Math.random() * 8}s`,
              animationDuration: `${Math.random() * 16 + 10}s`,
            }}
          />
        ))}
      </div>

      <div className="relative z-10 grid grid-cols-1 gap-8 lg:grid-cols-2">
        <div className="flex flex-col justify-center gap-4">
          <h1 className="text-4xl font-semibold tracking-tight">Vamos conversar! 👋</h1>
          <p className="max-w-md text-white/80">
            Dúvidas, sugestões, suporte ou parceria? Envie sua mensagem que o time da Saastra responde por e-mail.
          </p>
          <div className="flex items-center gap-2 text-sm text-white/80">
            <Mail className="size-4" /> contato@estevamsouza.com.br
          </div>
          <div className="flex items-center gap-2 text-sm text-white/80">
            <MessageSquare className="size-4" /> Resposta em até 1 dia útil
          </div>
        </div>

        <div className="rounded-2xl bg-white/95 p-6 text-foreground shadow-2xl backdrop-blur">
          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <Label className="text-xs">Nome</Label>
              <Input value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label className="text-xs">E-mail</Label>
              <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
          </div>

          <div className="mt-3 flex flex-col gap-1.5">
            <Label className="text-xs">Assunto</Label>
            <div className="flex flex-wrap gap-2">
              {SUBJECTS.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => toggleTag(t)}
                  className={`rounded-full border px-3 py-1 text-xs transition-colors ${
                    tags.includes(t) ? "border-emerald-600 bg-emerald-600 text-white" : "border-input text-muted-foreground hover:bg-muted"
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-3 flex flex-col gap-1.5">
            <Label className="text-xs">Mensagem</Label>
            <Textarea rows={5} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Como podemos ajudar?" />
          </div>

          <Button onClick={send} disabled={sending} className="mt-4 w-full">
            {sending ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />} Enviar mensagem
          </Button>
        </div>
      </div>

      <style>{`
        @keyframes contact-bubble-rise {
          0% { transform: translateY(0) scale(1); opacity: 0; }
          10% { opacity: 1; }
          100% { transform: translateY(-120px) scale(1.4); opacity: 0; }
        }
        .contact-bubble { animation-name: contact-bubble-rise; animation-iteration-count: infinite; animation-timing-function: ease-in-out; }
      `}</style>
    </section>
  );
}
