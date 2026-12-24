<div align="center">

<img src="public/brand-logo.png" alt="SaaS Manager" width="130" />

# SaaS Manager — Painel & Vitrine do Ecossistema de SaaS

**O painel central que cataloga, monitora e apresenta todo o portfólio de SaaS: dashboard administrativo + vitrine pública com prévias, métricas, ofertas e IA.**

O **SaaS Manager** (studio-admin) é o **hub central** do ecossistema: um dashboard administrativo completo (métricas, produtos, ofertas, calendário, chat, e-mail, portfólio) e uma **vitrine pública** (`/vitrine`) que apresenta cada SaaS com prévia da landing, categorias, busca ⌘K e página de detalhe. É onde todo o portfólio é cadastrado, medido e exibido.

🔗 **Produção:** [saas-manager-three.vercel.app](https://saas-manager-three.vercel.app)

<br/>

![Next.js](https://img.shields.io/badge/Next.js-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)
![Radix UI](https://img.shields.io/badge/Radix_UI-161618?style=for-the-badge&logo=radixui&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-3FCF8E?style=for-the-badge&logo=supabase&logoColor=white)
![Stripe](https://img.shields.io/badge/Stripe-635BFF?style=for-the-badge&logo=stripe&logoColor=white)
![Vercel](https://img.shields.io/badge/Deploy_Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white)

</div>

---

## 🎯 O que é o SaaS Manager

O **catálogo e centro de comando** dos SaaS: cadastra cada produto (domínio, plano, métricas, logo), acompanha indicadores e publica a **vitrine** — o marketplace público que apresenta todos os sistemas com prévia e detalhes.

## 👥 Para quem serve

- O **operador do portfólio** que gerencia todos os SaaS num lugar.
- **Visitantes** que exploram a vitrine pública de produtos.
- Uso interno para **métricas, ofertas e monitoramento**.

## ✨ Funcionalidades

- **Vitrine pública** — catálogo com prévia da landing, categorias, busca ⌘K e detalhe (`/vitrine`, `/vitrine/[slug]`)
- **Dashboard** — métricas do portfólio (`/dashboard`)
- **Produtos** — cadastro dos SaaS: domínio, plano, logo, métricas (`/dashboard/products`)
- **Ofertas e contato** — (`/dashboard/offers`, `/dashboard/contact`)
- **Calendário** — agenda com FullCalendar (`/dashboard/calendar`)
- **Chat e e-mail** — (`/chat`, `/mail`)
- **Vitrines por usuário** — (`/[user]/vitrine`, `/[user]/projetos`)
- **Agentes e papéis** — (`/api/agents`, `/api/roles`)

## 🖼️ Vitrine e prévias

A vitrine lê os produtos de `saas_products` (nome, domínio, categoria, `image_url` do logo, `social.shot_url`). As **prévias** são screenshots da landing pré-capturados via **thum.io** e servidos do **Supabase Storage** (bucket `site-shots`), com fallback ao vivo — garantindo imagem para todos os cards.

## 🧰 Stack tecnológica

- **Next.js** (App Router, RSC) · **React** · **TypeScript**
- **Tailwind CSS** + **Radix UI** + **@base-ui/react** + **cmdk**
- **Supabase** (`@supabase/ssr`, Postgres, Auth, RLS, Storage)
- **Stripe** · **@tanstack/react-table** · **@fullcalendar/react** · **@dnd-kit** · **Recharts**
- **Vercel** (deploy) · screenshots via thum.io + Storage

## 🧭 Rotas principais

- **Vitrine (external)**: `/vitrine`, `/vitrine/[slug]`, `/projetos`, `/[user]/vitrine`, `/[user]/projetos`, `/admin/vitrine`
- **Dashboard (main)**: `/dashboard`, `/dashboard/products`, `/dashboard/offers`, `/dashboard/contact`, `/dashboard/calendar`, `/chat`, `/mail`
- **Auth**: `/auth/v1/login`, `/auth/v1/register`, `/auth/v2/login`, `/auth/v2/register`, `/2fa`
- **API**: `/api/webhook`, `/api/offers`, `/api/portal`, `/api/track`, `/api/refresh-metrics`, `/api/refresh-metrics-cache`, `/api/calendar`, `/api/agents`, `/api/roles`, `/api/checkout`, `/api/telegram`, `/api/portfolio`, `/api/vitrine/refresh`

## 🔐 Variáveis de ambiente

```env
NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
SUPABASE_URL=...
SUPABASE_SERVICE_ROLE=...
STRIPE_SECRET_KEY=sk_live_...
STRIPE_WEBHOOK_SECRET=whsec_...
```

## ▶️ Como rodar localmente

```bash
npm install\ncp .env.example .env.local   # preencha as variáveis\nnpm run dev
```

## 📜 Scripts

| Script | Ação |\n|---|---|\n| `npm run dev` | desenvolvimento |\n| `npm run build` | build de produção |\n| `npm run start` | sobe o build |\n| `npm run lint` | lint |

## 🛡️ Segurança

- Autenticação e isolamento de dados por conta (RLS no Supabase).\n- Webhooks de pagamento assinados; chave `service_role` restrita ao servidor.\n- 2FA quando disponível e boas práticas de headers/CSP.

## 🗺️ Roadmap

- Métricas em tempo real por SaaS (uptime, MRR)
- Editor da vitrine no próprio painel
- Relatórios consolidados do portfólio
- Automações de marketing por produto

## 📄 Licença

Projeto proprietário. Todos os direitos reservados ao autor.

---

<div align="center">
Feito com ❤ · <a href="https://saas-manager-three.vercel.app">saas-manager-three.vercel.app</a>
</div>
