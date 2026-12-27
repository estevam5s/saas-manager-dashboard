/** O que é segredo e o que pode aparecer na tela. Na dúvida, é segredo. */
const PUBLICAS =
  /(^|_)(URL|REF|APP|LOGIN|CLIENT_ID|SITE_KEY|PUBLISHABLE_KEY|INBOX_IDENTIFIER|ANON_KEY)$|^NEXT_PUBLIC_|^VITE_|^REACT_APP_/;
export const ehSegredo = (chave: string) => !PUBLICAS.test(chave);

/** Nunca devolve o segredo: só o fim, para a pessoa reconhecer qual é. */
export const mascarar = (v: string) => (v.length >= 16 ? `•••• ${v.slice(-4)}` : "••••••");

/** Valor copiado da Vercel ainda cifrado por ela ({"v":"v2","c":...} em base64): fora de lá não abre nada. */
export const veioCifrado = (v: string) => v.startsWith("eyJ2Ijoi");

export const GRUPOS = [
  { id: "supabase", nome: "Supabase", re: /SUPABASE/ },
  { id: "stripe", nome: "Stripe", re: /STRIPE/ },
  { id: "google", nome: "Google", re: /GOOGLE/ },
  { id: "github", nome: "GitHub", re: /GITHUB/ },
  { id: "turnstile", nome: "Turnstile", re: /TURNSTILE/ },
  { id: "outras", nome: "Outras", re: /./ },
] as const;
export const grupoDe = (chave: string) => GRUPOS.find((g) => g.re.test(chave))?.id ?? "outras";

const ROTULOS: Record<string, string> = {
  SUPABASE_URL: "Endereço do projeto",
  SUPABASE_REF: "Código do projeto",
  SUPABASE_ANON_KEY: "Chave pública (anon)",
  SUPABASE_SERVICE_ROLE_KEY: "Chave de serviço (service_role)",
  SUPABASE_SERVICE_ROLE: "Chave de serviço (service_role)",
  SUPABASE_ACCESS_TOKEN: "Token de gestão (sbp_)",
  SUPABASE_MGMT_TOKEN: "Token de gestão novo (sbp_)",
  SUPABASE_LOGIN: "Login do painel",
  SUPABASE_PASSWORD: "Senha do banco ou painel",
  STRIPE_APP: "Conta",
  STRIPE_SECRET_KEY: "Chave secreta (sk)",
  STRIPE_RESTRICTED_KEY: "Chave restrita (rk)",
  STRIPE_PUBLISHABLE_KEY: "Chave pública (pk)",
  STRIPE_WEBHOOK_SECRET: "Segredo do webhook",
  GOOGLE_CLIENT_ID: "Client ID",
  GOOGLE_CLIENT_SECRET: "Client secret",
  GITHUB_CLIENT_ID: "Client ID",
  GITHUB_CLIENT_SECRET: "Client secret",
  TURNSTILE_SITE_KEY: "Chave do site",
  TURNSTILE_SECRET_KEY: "Chave secreta",
};
export const rotulo = (chave: string) => {
  const limpa = chave.replace(/^(NEXT_PUBLIC|VITE|REACT_APP)_/, "");
  return ROTULOS[limpa] ?? chave;
};
export const CHAVE_VALIDA = /^[A-Z][A-Z0-9_]{1,79}$/;
