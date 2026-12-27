"use client";

import { useEffect, useState } from "react";

import { useRouter } from "next/navigation";

import { BadgeCheck, Bell, CreditCard, LogOut } from "lucide-react";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { createClient } from "@/lib/supabase/client";
import { esquecerSegundoFator } from "@/lib/tfa";
import { getInitials } from "@/lib/utils";

type Account = { name: string; email: string; avatar: string; role: string };

export function AccountSwitcher(_props: { users?: unknown }) {
  const router = useRouter();
  const supabase = createClient();
  const [user, setUser] = useState<Account>({ name: "Conta", email: "", avatar: "", role: "" });

  useEffect(() => {
    void (async () => {
      const {
        data: { user: u },
      } = await supabase.auth.getUser();
      if (!u) return;
      const { data: p } = await supabase
        .from("profiles")
        .select("name,email,role,avatar_url")
        .eq("id", u.id)
        .maybeSingle();
      setUser({
        name: p?.name || u.email || "Conta",
        email: p?.email || u.email || "",
        avatar: (p as any)?.avatar_url || "",
        role: p?.role === "admin" ? "Administrador" : "Cliente",
      });
    })();
  }, [supabase]);

  async function logout() {
    await esquecerSegundoFator();
    await supabase.auth.signOut();
    router.push("/auth/v1/login");
    router.refresh();
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Avatar className="size-8 rounded-lg">
          <AvatarImage src={user.avatar || undefined} alt={user.name} />
          <AvatarFallback>{getInitials(user.name)}</AvatarFallback>
        </Avatar>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="min-w-56 space-y-1 rounded-lg" side="bottom" align="end" sideOffset={4}>
        <div className="flex w-full items-center gap-2 px-1 py-1.5">
          <Avatar className="size-9 rounded-lg">
            <AvatarImage src={user.avatar || undefined} alt={user.name} />
            <AvatarFallback>{getInitials(user.name)}</AvatarFallback>
          </Avatar>
          <div className="grid min-w-0 flex-1 text-left text-sm leading-tight">
            <span className="truncate font-semibold">{user.name}</span>
            <span className="text-muted-foreground truncate text-xs">{user.email}</span>
          </div>
        </div>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuItem onClick={() => router.push("/dashboard/profile")}>
            <BadgeCheck />
            Conta
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => router.push("/dashboard/billing")}>
            <CreditCard />
            Cobrança
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => window.open("mailto:contato@estevamsouza.com.br?subject=Suporte%20Saastra")}>
            <Bell />
            Suporte
          </DropdownMenuItem>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={logout}>
          <LogOut />
          Sair
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
