-- ====================================================================
-- SaaS Manager — backend de gestão centralizada de múltiplos SaaS
-- Supabase project: ncsumvzjdvamtyrfmvxh
-- ====================================================================

create extension if not exists pgcrypto;

create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end; $$;

-- is_admin(): admin via claim do JWT ou profiles.role
create or replace function public.is_admin()
returns boolean language plpgsql stable security definer set search_path=public as $$
declare v boolean := false;
begin
  begin if coalesce((auth.jwt() -> 'app_metadata' ->> 'role'),'')='admin' then return true; end if; exception when others then null; end;
  begin execute 'select exists(select 1 from public.profiles where id=auth.uid() and role=''admin'')' into v; exception when others then v:=false; end;
  return coalesce(v,false);
end; $$;

-- Perfis (admin único do ecossistema)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text, name text, role text default 'admin',
  created_at timestamptz default now(), updated_at timestamptz default now()
);
alter table public.profiles enable row level security;
drop policy if exists prof_self on public.profiles;
create policy prof_self on public.profiles for all using (id=auth.uid() or public.is_admin()) with check (id=auth.uid() or public.is_admin());
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path=public as $$
begin
  insert into public.profiles(id,email,name,role) values (new.id,new.email,coalesce(new.raw_user_meta_data->>'name',new.email),'admin')
  on conflict (id) do nothing;
  return new;
end; $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- ====================================================================
-- PRODUTOS SaaS
-- ====================================================================
create table if not exists public.saas_products (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  description text,
  category text,                          -- Educação, Gestão, CRM, Financeiro, Produtividade, Marketing...
  status text default 'ativo',            -- ativo | beta | desenvolvimento | pausado
  image_url text,
  domain text,
  vercel_url text,
  domain_renewal_date date,               -- data de renovação do domínio
  repo_url text,
  supabase_ref text,
  supabase_url text,
  stripe_account text,
  social jsonb default '{}'::jsonb,        -- {instagram,linkedin,twitter,youtube,site}
  monthly_price numeric(10,2) default 0,
  yearly_price numeric(10,2) default 0,
  lifetime_price numeric(10,2) default 0,
  clients int default 0,
  monthly_revenue numeric(12,2) default 0,
  monthly_cost numeric(12,2) default 0,
  sort_order int default 0,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);
drop trigger if exists trg_touch_products on public.saas_products;
create trigger trg_touch_products before update on public.saas_products for each row execute function public.touch_updated_at();

-- Variáveis de ambiente / acessos por produto (sensível: só admin)
create table if not exists public.saas_env_vars (
  id uuid primary key default gen_random_uuid(),
  product_id uuid references public.saas_products(id) on delete cascade,
  key text not null,
  value text,
  category text default 'env',            -- env | supabase | stripe | api | other
  is_secret boolean default true,
  created_at timestamptz default now()
);
create index if not exists idx_env_product on public.saas_env_vars(product_id);

-- Métricas (série temporal por produto)
create table if not exists public.saas_metrics (
  id uuid primary key default gen_random_uuid(),
  product_id uuid references public.saas_products(id) on delete cascade,
  date date not null default current_date,
  clients int default 0,
  new_clients int default 0,
  active_accounts int default 0,
  mrr numeric(12,2) default 0,
  arr numeric(12,2) default 0,
  churn numeric(5,2) default 0,
  conversion numeric(5,2) default 0,
  created_at timestamptz default now(),
  unique (product_id, date)
);
create index if not exists idx_metrics_product on public.saas_metrics(product_id, date desc);

-- Financeiro (receitas/despesas por produto)
create table if not exists public.saas_finances (
  id uuid primary key default gen_random_uuid(),
  product_id uuid references public.saas_products(id) on delete cascade,
  type text not null,                     -- receita | despesa | investimento
  category text,                          -- assinatura | servidor | api | ferramenta | dominio | outro
  description text,
  amount numeric(12,2) not null default 0,
  date date not null default current_date,
  created_at timestamptz default now()
);
create index if not exists idx_fin_product on public.saas_finances(product_id, date desc);

-- Ofertas / campanhas
create table if not exists public.saas_offers (
  id uuid primary key default gen_random_uuid(),
  product_id uuid references public.saas_products(id) on delete cascade,
  title text not null, description text,
  discount_type text default 'percent',   -- percent | fixed | coupon
  discount_value numeric(10,2) default 0,
  coupon_code text, active boolean default true,
  starts_at timestamptz, ends_at timestamptz,
  created_at timestamptz default now()
);

-- Logs / auditoria
create table if not exists public.saas_logs (
  id bigserial primary key,
  product_id uuid references public.saas_products(id) on delete set null,
  action text, detail text, level text default 'info',
  actor text, created_at timestamptz default now()
);
create index if not exists idx_logs_created on public.saas_logs(created_at desc);

-- RLS: tudo só para admin autenticado
alter table public.saas_products enable row level security;
alter table public.saas_env_vars enable row level security;
alter table public.saas_metrics enable row level security;
alter table public.saas_finances enable row level security;
alter table public.saas_offers enable row level security;
alter table public.saas_logs enable row level security;
do $$ declare t text;
begin
  foreach t in array array['saas_products','saas_env_vars','saas_metrics','saas_finances','saas_offers','saas_logs'] loop
    execute format('drop policy if exists %I_admin on public.%I', t, t);
    execute format('create policy %I_admin on public.%I for all using (public.is_admin()) with check (public.is_admin())', t, t);
  end loop;
end $$;

grant all on all tables in schema public to authenticated, service_role;
grant all on all sequences in schema public to authenticated, service_role;
