import { clientIp, rateLimit } from "@/lib/rate-limit";
import { createAdminClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

// GIF transparente 1x1 (para uso como pixel <img>)
const PIXEL = Buffer.from("R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7", "base64");

function deviceFromUA(ua: string): string {
  if (/mobile|iphone|android.*mobile/i.test(ua)) return "mobile";
  if (/ipad|tablet|android(?!.*mobile)/i.test(ua)) return "tablet";
  return "desktop";
}

async function record(req: Request, params: URLSearchParams) {
  try {
    if (!(await rateLimit(`track:${clientIp(req)}`, 60, 60_000)).ok) return;
    const h = req.headers;
    const corta = (v: string | null, n: number) => (v ? v.slice(0, n) : null);
    const slug = params.get("p") || params.get("slug") || "";
    if (slug && !/^[a-z0-9._-]{1,80}$/i.test(slug)) return;
    const admin = createAdminClient();
    await admin.from("visits").insert({
      product_slug: slug || null,
      country: h.get("x-vercel-ip-country") || null,
      city: h.get("x-vercel-ip-city") ? decodeURIComponent(h.get("x-vercel-ip-city")!) : null,
      region: h.get("x-vercel-ip-country-region") || null,
      device: deviceFromUA(h.get("user-agent") || ""),
      referrer: corta(params.get("r") || h.get("referer"), 300),
      path: corta(params.get("path"), 200),
    });
  } catch {
    /* tracking nunca quebra o site cliente */
  }
}

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

export async function OPTIONS() {
  return new Response(null, { status: 204, headers: CORS });
}

export async function GET(req: Request) {
  const url = new URL(req.url);
  await record(req, url.searchParams);
  return new Response(PIXEL, {
    status: 200,
    headers: { "Content-Type": "image/gif", "Cache-Control": "no-store, max-age=0", ...CORS },
  });
}

export async function POST(req: Request) {
  const url = new URL(req.url);
  const body = await req.json().catch(() => ({}));
  const params = new URLSearchParams({ ...Object.fromEntries(url.searchParams), ...body });
  await record(req, params);
  return Response.json({ ok: true }, { headers: CORS });
}
