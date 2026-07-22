-- ╔══════════════════════════════════════════════════════════════════╗
-- ║  Portfólio — projetos profissionais (não-SaaS) + token GitHub      ║
-- ╚══════════════════════════════════════════════════════════════════╝

create table if not exists public.portfolio_projects (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid,                       -- auth.users.id de quem cadastrou
  owner_username text,                 -- usado em /[user]/vitrine
  name text not null,
  image_url text,
  site_url text,                       -- url do site ou serviço backend
  repo_url text,                       -- github/gitlab/bitbucket
  repo_provider text default 'github', -- github | gitlab | bitbucket
  stack text[] default '{}',
  description text,
  category text,
  version text,
  featured boolean default false,
  stars int default 0,
  status text default 'ativo',         -- ativo | arquivado
  sort_order int default 0,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);
create index if not exists idx_portfolio_owner on public.portfolio_projects(owner_username);
create index if not exists idx_portfolio_category on public.portfolio_projects(category);

-- token do GitHub por usuário (cada um cola o seu no painel)
alter table public.profiles add column if not exists github_token text;
alter table public.profiles add column if not exists username text;

-- RLS: catálogo público é legível por todos; escrita só via service_role
alter table public.portfolio_projects enable row level security;
drop policy if exists "portfolio public read" on public.portfolio_projects;
create policy "portfolio public read" on public.portfolio_projects for select using (status = 'ativo');

grant select on public.portfolio_projects to anon, authenticated;
grant all on public.portfolio_projects to service_role;

notify pgrst, 'reload schema';
