import { authenticateAdmin, unauthorized } from "@/lib/admin-auth";
import { lerCopias } from "@/lib/copias";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, x-admin-key",
};
export function OPTIONS() {
  return new Response(null, { status: 204, headers: cors });
}

async function safeJson(url: string, headers: Record<string, string>, ms = 8000) {
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), ms);
    const r = await fetch(url, { headers, signal: ctrl.signal });
    clearTimeout(t);
    if (!r.ok) return null;
    return await r.json();
  } catch {
    return null;
  }
}

// Infraestrutura: métricas da VPS (CPU/RAM/disco), containers Docker e backups.
// Proxia os agentes já configurados no ambiente (graceful: retorna null se indisponível).
export async function GET(req: Request) {
  if (!(await authenticateAdmin(req))) return unauthorized();

  const vpsBase = process.env.VPS_AGENT_URL;
  const vpsToken = process.env.VPS_AGENT_TOKEN;
  const vpsHeaders: Record<string, string> = vpsToken
    ? { Authorization: `Bearer ${vpsToken}`, "x-agent-token": vpsToken }
    : {};

  const [metrics, docker, backups] = await Promise.all([
    vpsBase ? safeJson(`${vpsBase}/metrics`, vpsHeaders) : Promise.resolve(null),
    vpsBase ? safeJson(`${vpsBase}/docker/ps`, vpsHeaders) : Promise.resolve(null),
    lerCopias(),
  ]);

  // Verificação de estabilidade da VPS: avalia CPU/RAM/disco contra limiares.
  const num = (v: any) => (typeof v === "object" && v ? Number(v.percent ?? v.used_percent ?? 0) : Number(v) || 0);
  let stable = null as boolean | null;
  const issues: string[] = [];
  if (metrics) {
    const cpu = num(metrics.cpu ?? metrics.cpu_percent);
    const ram = num(metrics.ram ?? metrics.memory);
    const disk = num(metrics.disk);
    if (cpu >= 90) issues.push(`CPU crítica (${cpu}%)`);
    else if (cpu >= 75) issues.push(`CPU alta (${cpu}%)`);
    if (ram >= 90) issues.push(`RAM crítica (${ram}%)`);
    else if (ram >= 80) issues.push(`RAM alta (${ram}%)`);
    if (disk >= 90) issues.push(`Disco crítico (${disk}%)`);
    else if (disk >= 80) issues.push(`Disco alto (${disk}%)`);
    stable = !issues.some((i) => i.includes("crítica") || i.includes("crítico"));
  }

  return Response.json(
    {
      vps: metrics
        ? {
            available: true,
            cpu: metrics.cpu ?? metrics.cpu_percent ?? null,
            ram: metrics.ram ?? metrics.memory ?? null,
            disk: metrics.disk ?? null,
            uptime: metrics.uptime ?? null,
            hostname: metrics.hostname ?? null,
            stable,
            issues,
            verdict: stable === null ? "desconhecido" : stable ? "ESTÁVEL" : "INSTÁVEL",
            raw: metrics,
          }
        : { available: false, stable: null, verdict: "indisponível", issues: [] },
      docker: docker
        ? { available: true, containers: docker.containers ?? docker ?? [] }
        : { available: false, containers: [] },
      backups: {
        available: !!backups.dados,
        // Formato que a CLI lê: bancos do último dia primeiro, depois o código dos sistemas.
        items: [
          ...(backups.dados?.bancos?.dias[0]?.arquivos ?? []).map((a) => ({ name: a.nome, size_bytes: a.bytes })),
          ...(backups.dados?.sistemas ?? []).map((c) => ({ name: c.id, size_bytes: c.bytes })),
        ],
      },
      configured: { vps: !!vpsBase, backups: !!process.env.BACKUP_API_URL, n8n: !!process.env.N8N_API_URL },
    },
    { headers: cors },
  );
}
