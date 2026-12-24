import { revalidatePath, revalidateTag } from "next/cache";

import { SAAS_METRICS_TAG } from "@/lib/saas-metrics-server";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

// Força o recálculo on-demand das métricas (revalida a página → recalcula ao vivo). Apenas admin.
export async function POST() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if ((user?.app_metadata as any)?.role !== "admin") {
    return Response.json({ error: "forbidden" }, { status: 403 });
  }
  revalidateTag(SAAS_METRICS_TAG, { expire: 0 });
  revalidatePath("/dashboard/default");
  return Response.json({ ok: true });
}
