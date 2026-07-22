import { createClient as createSb } from "@supabase/supabase-js";

// Cliente para o banco de Campanhas (Meta + UTMify), gerido pela skill do Claude.
// Fica num Supabase dedicado (não o do Saastra), mas as campanhas são chaveadas por
// `saas_slug` = slug do produto em `saas_products`, integrando com o portfólio.
export function createCampaignsClient() {
  return createSb(process.env.CAMPAIGNS_SUPABASE_URL!, process.env.CAMPAIGNS_SUPABASE_SERVICE_ROLE!, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

export const UTM_TEMPLATE =
  "utm_source=FB&utm_campaign={{campaign.name}}|{{campaign.id}}&utm_medium={{adset.name}}|{{adset.id}}&utm_content={{ad.name}}|{{ad.id}}&utm_term={{placement}}";
