import type { User } from "@supabase/supabase-js";

// O papel que vale é o do app_metadata, gravado só pelo servidor. A linha de `profiles` é do
// próprio usuário (ele pode editar ou apagar), então nunca decide acesso.
export function ehAdmin(user: Pick<User, "app_metadata"> | null | undefined): boolean {
  return (user?.app_metadata as { role?: string } | undefined)?.role === "admin";
}
