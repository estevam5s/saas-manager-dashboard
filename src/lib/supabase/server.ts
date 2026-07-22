import { cookies } from "next/headers";

import { createServerClient } from "@supabase/ssr";

export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          // chamado de um Server Component — ignorável quando há middleware de refresh
        }
      },
    },
  });
}

// Cliente com service_role para operações administrativas no servidor (nunca expor no client)
export function createAdminClient() {
  const { createClient: createSb } = require("@supabase/supabase-js");
  return createSb(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE!, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}
