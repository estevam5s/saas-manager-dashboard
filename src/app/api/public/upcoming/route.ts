import { NextResponse } from "next/server";

import { createAdminClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

// "SaaS em breve": a IA analisa o catálogo existente e projeta novos SaaS que
// entram no roadmap. Revela 5 por dia a partir da data de lançamento da vitrine.
const LAUNCH = new Date("2026-07-10T00:00:00-03:00");
const PER_DAY = 5;

// Pool projetado (categorias adjacentes ao portfólio). Serve como fallback e como
// semente estável para a IA enriquecer. É grande o bastante para semanas de releases.
const POOL: { name: string; category: string; description: string }[] = [
  { name: "InvoiceFlow", category: "Financeiro", description: "Emissão e cobrança recorrente de faturas com régua automática e conciliação bancária." },
  { name: "ChurnGuard", category: "Analytics", description: "IA que prevê cancelamentos e dispara campanhas de retenção antes do cliente sair." },
  { name: "DocuSign BR", category: "Ferramentas", description: "Assinatura eletrônica com validade jurídica e trilha de auditoria (ICP-Brasil)." },
  { name: "SupportGenie", category: "Atendimento", description: "Central de tickets com respostas sugeridas por IA e base de conhecimento." },
  { name: "PayLink", category: "Financeiro", description: "Links de pagamento e checkout sem código, com split e antifraude." },
  { name: "LeadRadar", category: "Marketing", description: "Enriquecimento e qualificação de leads B2B com scoring automático." },
  { name: "StockSense", category: "Gestão", description: "Previsão de demanda e reposição inteligente de estoque por IA." },
  { name: "TimeSheet Pro", category: "Gestão", description: "Ponto eletrônico, banco de horas e folha de apoio para pequenas equipes." },
  { name: "SEO Copilot", category: "Marketing", description: "Auditoria contínua de SEO com sugestões acionáveis e monitor de ranking." },
  { name: "MailForge", category: "Marketing", description: "E-mail marketing transacional com editor visual e automações por gatilho." },
  { name: "ContractIQ", category: "Ferramentas", description: "Revisão de contratos por IA: cláusulas de risco, prazos e resumo executivo." },
  { name: "HelpDeskAI", category: "Atendimento", description: "Chatbot omnichannel treinado nos seus documentos, com hand-off humano." },
  { name: "ExpenseTrack", category: "Financeiro", description: "Gestão de despesas corporativas com captura de nota fiscal por foto." },
  { name: "FormWizard", category: "Ferramentas", description: "Construtor de formulários e pesquisas com lógica condicional e webhooks." },
  { name: "TeamPulse", category: "Gestão", description: "Pesquisas de clima e eNPS com dashboards de engajamento por time." },
  { name: "BillingHub", category: "Financeiro", description: "Motor de assinaturas, dunning e métricas de MRR/ARR conectado ao Stripe." },
  { name: "SocialScheduler", category: "Marketing", description: "Agendamento e análise de posts multi-rede com sugestões de conteúdo por IA." },
  { name: "DataBridge", category: "Ferramentas", description: "Integrações no-code entre seus apps com filas, retries e logs." },
  { name: "RecruitFlow", category: "Gestão", description: "ATS enxuto com triagem de currículos por IA e agenda de entrevistas." },
  { name: "InsightBoard", category: "Analytics", description: "Painéis self-service que conectam suas planilhas e bancos em minutos." },
  { name: "VoiceNotes", category: "Ferramentas", description: "Transcrição e resumo de reuniões com itens de ação automáticos." },
  { name: "LoyaltyLoop", category: "Marketing", description: "Programa de fidelidade e cashback para pequenos negócios locais." },
  { name: "ComplianceOS", category: "Segurança", description: "Gestão de LGPD: mapeamento de dados, consentimento e relatórios de incidente." },
  { name: "MenuBoard", category: "Atendimento", description: "Cardápio digital com QR, pedidos na mesa e integração com o caixa." },
  { name: "FreightFlow", category: "Gestão", description: "Cotação e rastreio de fretes com etiquetas e conciliação de transportadoras." },
  { name: "AppointmentAI", category: "Atendimento", description: "Agendamento com confirmação por WhatsApp e redução de no-show por IA." },
  { name: "KnowledgeVault", category: "Ferramentas", description: "Wiki interna com busca semântica e respostas citadas nas fontes." },
  { name: "CashFlow360", category: "Financeiro", description: "Fluxo de caixa projetado com cenários e alertas de saldo mínimo." },
  { name: "AdSpyBR", category: "Marketing", description: "Monitor de anúncios de concorrentes com alertas de novas campanhas." },
  { name: "OnboardFlow", category: "Gestão", description: "Onboarding de clientes e colaboradores com checklists e automações." },
];

export async function GET() {
  const days = Math.max(1, Math.floor((Date.now() - LAUNCH.getTime()) / 86_400_000) + 1);
  const reveal = Math.min(POOL.length, days * PER_DAY);

  // contexto: quantos SaaS já existem (para a mensagem)
  let existing = 0;
  try {
    const admin = createAdminClient();
    const { count } = await admin.from("saas_products").select("id", { count: "exact", head: true }).eq("status", "ativo");
    existing = count || 0;
  } catch { /* ignore */ }

  const eta = (i: number) => {
    const d = new Date(LAUNCH.getTime() + Math.floor(i / PER_DAY) * 86_400_000);
    return d.toLocaleDateString("pt-BR", { day: "2-digit", month: "short" });
  };

  const items = POOL.slice(0, reveal).map((p, i) => ({ ...p, eta: eta(i) }));
  return NextResponse.json({
    items,
    per_day: PER_DAY,
    day: days,
    existing,
    total_planned: POOL.length,
  });
}
