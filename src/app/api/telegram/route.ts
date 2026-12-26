import { rateLimit } from "@/lib/rate-limit";
import { igualSeguro } from "@/lib/segredo";
import { createAdminClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

const TOKEN = process.env.TELEGRAM_BOT_TOKEN!;
const PASSWORD = process.env.TELEGRAM_BOT_PASSWORD || "";
const API = () => `https://api.telegram.org/bot${TOKEN}`;

const brl = (v: number) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(v || 0);
const num = (v: number) => new Intl.NumberFormat("pt-BR").format(v || 0);

async function tg(method: string, body: any) {
  return fetch(`${API()}/${method}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

const MENU = {
  inline_keyboard: [
    [
      { text: "📊 Visão geral", callback_data: "overview" },
      { text: "💰 Financeiro", callback_data: "finance" },
    ],
    [
      { text: "📦 SaaS / Produtos", callback_data: "products" },
      { text: "👥 Clientes", callback_data: "clients" },
    ],
    [
      { text: "🌍 Visitas", callback_data: "visits" },
      { text: "🗂 Planos", callback_data: "plans" },
    ],
    [
      { text: "🔄 Atualizar métricas", callback_data: "refresh" },
      { text: "🩺 Status", callback_data: "status" },
    ],
    [
      { text: "❓ Ajuda", callback_data: "help" },
      { text: "🚪 Sair", callback_data: "logout" },
    ],
  ],
};
const BACK = { inline_keyboard: [[{ text: "⬅️ Menu", callback_data: "menu" }]] };
const MENU_TEXT = "🟢 *Saastra Admin*\n\nGerencie todos os seus SaaS. Escolha uma opção:";

async function isAuthed(chatId: number | string): Promise<boolean> {
  const admin = createAdminClient();
  const { data } = await admin.from("telegram_admins").select("chat_id").eq("chat_id", String(chatId)).maybeSingle();
  return !!data;
}

async function loadProducts(): Promise<any[]> {
  const admin = createAdminClient();
  const { data } = await admin
    .from("saas_products")
    .select("name,slug,status,clients,monthly_revenue,monthly_cost,domain,vercel_url,supabase_ref")
    .neq("status", "arquivado")
    .order("sort_order");
  return data ?? [];
}

async function section(key: string): Promise<{ text: string; markup?: any }> {
  const admin = createAdminClient();
  if (key === "overview") {
    const p = await loadProducts();
    const mrr = p.reduce((s, x) => s + Number(x.monthly_revenue || 0), 0);
    const clients = p.reduce((s, x) => s + Number(x.clients || 0), 0);
    return {
      text: `📊 *Visão geral*\n\n• Produtos: *${p.length}* (${p.filter((x) => x.status === "ativo").length} ativos)\n• Clientes: *${num(clients)}*\n• MRR: *${brl(mrr)}* · ARR: *${brl(mrr * 12)}*`,
    };
  }
  if (key === "finance") {
    const p = await loadProducts();
    const mrr = p.reduce((s, x) => s + Number(x.monthly_revenue || 0), 0);
    const cost = p.reduce((s, x) => s + Number(x.monthly_cost || 0), 0);
    return {
      text: `💰 *Financeiro*\n\n• Receita: *${brl(mrr)}*\n• Custos: *${brl(cost)}*\n• Lucro: *${brl(mrr - cost)}*\n• Margem: *${mrr ? (((mrr - cost) / mrr) * 100).toFixed(1) : 0}%*`,
    };
  }
  if (key === "products") {
    const p = await loadProducts();
    const rows = p.map((x) => [
      { text: `${x.status === "ativo" ? "🟢" : "⚪"} ${x.name}`, callback_data: `p:${x.slug}` },
    ]);
    rows.push([{ text: "⬅️ Menu", callback_data: "menu" }]);
    return {
      text: `📦 *SaaS / Produtos (${p.length})*\n\nToque num produto para detalhes:`,
      markup: { inline_keyboard: rows },
    };
  }
  if (key.startsWith("p:")) {
    const slug = key.slice(2);
    const p = (await loadProducts()).find((x) => x.slug === slug);
    if (!p) return { text: "Produto não encontrado.", markup: BACK };
    const t = `📦 *${p.name}*\n\n• Status: ${p.status}\n• Clientes: *${num(p.clients || 0)}*\n• MRR: *${brl(Number(p.monthly_revenue || 0))}*\n• Domínio: ${p.domain || "—"}\n• Supabase: \`${p.supabase_ref || "—"}\`\n• Site: ${p.vercel_url || "—"}`;
    return {
      text: t,
      markup: {
        inline_keyboard: [
          [
            { text: "⬅️ Produtos", callback_data: "products" },
            { text: "🏠 Menu", callback_data: "menu" },
          ],
        ],
      },
    };
  }
  if (key === "clients") {
    const p = await loadProducts();
    const total = p.reduce((s, x) => s + Number(x.clients || 0), 0);
    const lines = p.filter((x) => x.clients).map((x) => `• ${x.name}: *${num(x.clients)}*`);
    return { text: `👥 *Clientes*\n\nTotal: *${num(total)}*\n${lines.join("\n")}` };
  }
  if (key === "visits") {
    const { count } = await admin.from("visits").select("id", { count: "exact", head: true });
    const { data: rows } = await admin.from("visits").select("country").limit(2000);
    const set = new Set((rows ?? []).map((r: any) => r.country).filter(Boolean));
    return { text: `🌍 *Visitas*\n\n• Total: *${num(count ?? 0)}*\n• Países: *${set.size}*` };
  }
  if (key === "plans") {
    const { data } = await admin.from("plans").select("name,monthly_price,billing_type").order("sort_order");
    const lines = (data ?? []).map(
      (x: any) => `• *${x.name}* — ${x.billing_type === "free" ? "grátis" : `${brl(Number(x.monthly_price))}/mês`}`,
    );
    return { text: `🗂 *Planos*\n\n${lines.join("\n")}` };
  }
  if (key === "refresh") {
    return {
      text: "🔄 Para atualizar clientes/MRR de cada SaaS, use o botão *Atualizar métricas* no painel web (/dashboard/products) — usa os tokens salvos.",
      markup: BACK,
    };
  }
  if (key === "status") {
    const { error } = await admin.from("saas_products").select("id", { head: true, count: "exact" });
    return { text: `🩺 *Status*\n\n• Banco: ${error ? "❌" : "✅ ok"}\n• Bot: ✅ online` };
  }
  if (key === "help") {
    return {
      text: "❓ *Ajuda*\n\n/login <senha> — autenticar\n/logout — sair\n/menu — abre o menu\n/overview /finance /products /clients /visits /plans /status",
    };
  }
  return { text: MENU_TEXT, markup: MENU };
}

export async function POST(req: Request) {
  if (!TOKEN) return Response.json({ ok: false });
  const update = await req.json().catch(() => ({}));

  // Callbacks (botões)
  if (update.callback_query) {
    const cq = update.callback_query;
    const chatId = cq.message?.chat?.id;
    const messageId = cq.message?.message_id;
    await tg("answerCallbackQuery", { callback_query_id: cq.id });

    if (!(await isAuthed(chatId))) {
      await tg("editMessageText", {
        chat_id: chatId,
        message_id: messageId,
        text: "🔒 Faça login: envie `/login <senha>`",
        parse_mode: "Markdown",
      });
      return Response.json({ ok: true });
    }
    if (cq.data === "logout") {
      await createAdminClient().from("telegram_admins").delete().eq("chat_id", String(chatId));
      await tg("editMessageText", {
        chat_id: chatId,
        message_id: messageId,
        text: "🚪 Você saiu. Envie `/login <senha>` para entrar.",
        parse_mode: "Markdown",
      });
      return Response.json({ ok: true });
    }
    if (cq.data === "menu") {
      await tg("editMessageText", {
        chat_id: chatId,
        message_id: messageId,
        text: MENU_TEXT,
        parse_mode: "Markdown",
        reply_markup: MENU,
      });
    } else {
      const { text, markup } = await section(cq.data);
      await tg("editMessageText", {
        chat_id: chatId,
        message_id: messageId,
        text,
        parse_mode: "Markdown",
        reply_markup: markup ?? BACK,
      });
    }
    return Response.json({ ok: true });
  }

  // Mensagens / comandos
  const msg = update.message;
  if (msg?.text) {
    const chatId = msg.chat.id;
    const text = msg.text.trim();

    // Login
    if (text.toLowerCase().startsWith("/login")) {
      const senha = text.split(/\s+/).slice(1).join(" ");
      if (
        !(await rateLimit(`telegram-login:${chatId}`, 5, 900_000)).ok ||
        !(await rateLimit("telegram-login:todos", 30, 900_000)).ok
      ) {
        await tg("sendMessage", { chat_id: chatId, text: "Muitas tentativas. Espere 15 minutos." });
        return Response.json({ ok: true });
      }
      if (igualSeguro(senha, PASSWORD)) {
        await createAdminClient()
          .from("telegram_admins")
          .upsert({ chat_id: String(chatId), username: msg.from?.username || null });
        await tg("sendMessage", {
          chat_id: chatId,
          text: "✅ Autenticado! Bem-vindo ao Saastra Admin.",
          parse_mode: "Markdown",
          reply_markup: MENU,
        });
      } else {
        await tg("sendMessage", { chat_id: chatId, text: "❌ Senha incorreta." });
      }
      return Response.json({ ok: true });
    }

    const authed = await isAuthed(chatId);
    if (!authed) {
      await tg("sendMessage", {
        chat_id: chatId,
        text: "🔒 *Saastra Admin*\n\nEnvie `/login <senha>` para acessar o gerenciamento dos seus SaaS.",
        parse_mode: "Markdown",
      });
      return Response.json({ ok: true });
    }

    const cmd = text.toLowerCase().replace(/^\//, "").split(/[\s@]/)[0];
    if (cmd === "logout") {
      await createAdminClient().from("telegram_admins").delete().eq("chat_id", String(chatId));
      await tg("sendMessage", { chat_id: chatId, text: "🚪 Você saiu." });
    } else if (cmd === "start" || cmd === "menu") {
      await tg("sendMessage", { chat_id: chatId, text: MENU_TEXT, parse_mode: "Markdown", reply_markup: MENU });
    } else if (["overview", "finance", "products", "clients", "visits", "plans", "status", "help"].includes(cmd)) {
      const { text: t, markup } = await section(cmd);
      await tg("sendMessage", { chat_id: chatId, text: t, parse_mode: "Markdown", reply_markup: markup ?? BACK });
    } else {
      await tg("sendMessage", { chat_id: chatId, text: "Comando não reconhecido. Use /menu.", reply_markup: MENU });
    }
  }
  return Response.json({ ok: true });
}

export async function GET() {
  return Response.json({ ok: true, bot: "Saastra", configured: Boolean(TOKEN) });
}
