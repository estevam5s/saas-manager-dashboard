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
    const h = req.headers;
    const admin = createAdminClient();
    await admin.from("visits").insert({
      product_slug: params.get("p") || params.get("slug") || null,
      country: h.get("x-vercel-ip-country") || null,
      city: h.get("x-vercel-ip-city") ? decodeURIComponent(h.get("x-vercel-ip-city")!) : null,
      region: h.get("x-vercel-ip-country-region") || null,
      device: deviceFromUA(h.get("user-agent") || ""),
      referrer: params.get("r") || h.get("referer") || null,
      path: params.get("path") || null,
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
