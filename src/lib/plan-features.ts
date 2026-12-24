// Fonte única de verdade do gating por plano.
// Espelha os planos vendidos: Essencial / Crescimento / Enterprise (+ Gratuito).

export const PLAN_RANK: Record<string, number> = {
  gratuito: 0,
  essencial: 1,
  crescimento: 2,
  enterprise: 3,
};

export function rankOf(slug?: string | null): number {
  return PLAN_RANK[slug ?? "gratuito"] ?? 0;
}

// Cada funcionalidade → plano mínimo que a libera (rank).
export const FEATURE_MIN_RANK = {
  // Essencial (1)
  mrr: 1, // Métricas de MRR
  clients: 1, // Clientes e assinaturas
  billing_status: 1, // Status de cobrança
  csv_export: 1, // Exportação CSV
  products: 0, // Produtos SaaS (limite por plano; gratuito = 1)
  // Crescimento (2)
  products_unlimited: 2, // Produtos ilimitados
  funnels: 2, // Funis de ativação
  segmentation: 2, // Segmentação por plano
  roles: 2, // Papéis e permissões
  churn: 2, // Indicadores de churn
  priority_support: 2, // Suporte prioritário
  // Enterprise (3)
  integrations: 3, // Integrações sob demanda
  sso_audit: 3, // SSO e auditoria
  raw_data: 3, // Acesso a dados brutos
  onboarding: 3, // Onboarding assistido
  sla: 3, // SLA dedicado
} as const;

export type FeatureKey = keyof typeof FEATURE_MIN_RANK;

export function planHasFeature(slug: string | null | undefined, feature: FeatureKey): boolean {
  return rankOf(slug) >= FEATURE_MIN_RANK[feature];
}

// Rotas do painel que clientes (não-admin) podem acessar conforme o plano.
// rank mínimo necessário; rotas ausentes aqui são admin-only.
export const CUSTOMER_ROUTE_MIN_RANK: Record<string, number> = {
  "/dashboard/billing": 0,
  "/dashboard/profile": 0,
  "/dashboard/default": 0, // dashboard principal (métricas dos próprios SaaS — per-tenant)
  "/dashboard/products": 0, // lista dos próprios SaaS (limite por plano)
  "/dashboard/finance": 1, // financeiro per-tenant (MRR/custos/lucro próprios)
  "/dashboard/invoice": 1, // status de cobrança / faturas
  "/dashboard/offers": 2, // segmentação / ofertas
};

// Home do cliente ao logar.
export const CUSTOMER_HOME = "/dashboard/default";

// Retorna o rank mínimo p/ a rota se for liberável a cliente, ou null se for admin-only.
export function customerRouteMinRank(pathname: string): number | null {
  if (pathname in CUSTOMER_ROUTE_MIN_RANK) return CUSTOMER_ROUTE_MIN_RANK[pathname];
  return null;
}
