"use client";

import { useRef, useState } from "react";

import { Camera, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createClient } from "@/lib/supabase/client";
import { getInitials } from "@/lib/utils";

export function ProfileForm({ profile }: { profile: Record<string, any> }) {
  const supabase = createClient();
  const [name, setName] = useState(profile?.name ?? "");
  const [company, setCompany] = useState(profile?.company_name ?? "");
  const [phone, setPhone] = useState(profile?.phone ?? "");
  const [avatar, setAvatar] = useState(profile?.avatar_url ?? "");
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const [saving, setSaving] = useState(false);

  async function uploadPhoto(file: File) {
    setUploading(true);
    try {
      const ext = file.name.split(".").pop() || "png";
      const path = `${profile.id}-${Date.now()}.${ext}`;
      const { error: upErr } = await supabase.storage.from("avatars").upload(path, file, { upsert: true });
      if (upErr) {
        toast.error("Erro ao enviar foto", { description: upErr.message });
        return;
      }
      const { data } = supabase.storage.from("avatars").getPublicUrl(path);
      const url = data.publicUrl;
      await supabase.from("profiles").update({ avatar_url: url }).eq("id", profile.id);
      setAvatar(url);
      toast.success("Foto atualizada.");
    } finally {
      setUploading(false);
    }
  }

  async function save() {
    setSaving(true);
    try {
      const { error } = await supabase
        .from("profiles")
        .update({ name, company_name: company || null, phone: phone || null })
        .eq("id", profile.id);
      if (error) {
        toast.error("Erro ao salvar", { description: error.message });
        return;
      }
      // também atualiza o metadata do auth (nome exibido)
      await supabase.auth.updateUser({ data: { name } });
      toast.success("Perfil atualizado.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card className="max-w-xl">
      <CardHeader>
        <CardTitle>Meu perfil</CardTitle>
        <CardDescription>Edite suas informações de conta</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="flex items-center gap-4">
          <Avatar className="size-16">
            <AvatarImage src={avatar || undefined} alt={name} />
            <AvatarFallback>{getInitials(name || "?")}</AvatarFallback>
          </Avatar>
          <div className="flex flex-col gap-1.5">
            <Button variant="outline" size="sm" disabled={uploading} onClick={() => fileRef.current?.click()}>
              {uploading ? <Loader2 className="size-4 animate-spin" /> : <Camera className="size-4" />} Mudar foto
            </Button>
            <span className="text-muted-foreground text-xs">PNG/JPG, até alguns MB.</span>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) uploadPhoto(f);
              }}
            />
          </div>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label>E-mail</Label>
          <Input value={profile?.email ?? ""} disabled />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label>Nome</Label>
          <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Seu nome" />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label>Empresa</Label>
          <Input value={company} onChange={(e) => setCompany(e.target.value)} placeholder="Nome da empresa" />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label>Telefone</Label>
          <Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="(00) 00000-0000" />
        </div>
        <div>
          <Button onClick={save} disabled={saving}>
            {saving && <Loader2 className="size-4 animate-spin" />}
            Salvar alterações
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
