-- Migration: 20261018110114_financeos_init.sql
-- Recorded hosted migration timestamp: 20261018110114 (18 October 2026)
-- Base tables, user-ownership RLS policies, financial connection metadata, and versioning triggers

create extension if not exists pgcrypto;

-- 1. Accounts
create table if not exists public.accounts (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 name text not null,
 institution text,
 type text not null,
 balance numeric(18,2) not null default 0,
 currency text not null default 'INR',
 connected boolean not null default false,
 last_synced_at timestamptz,
 client_version bigint not null default 0,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);

-- 2. Transactions
create table if not exists public.transactions (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 account_id uuid references public.accounts(id) on delete set null,
 destination_account_id uuid references public.accounts(id) on delete set null,
 amount numeric(18,2) not null,
 type text not null,
 category text,
 subcategory text,
 merchant text,
 description text,
 payment_method text,
 transaction_date timestamptz not null,
 source text not null default 'manual',
 external_id text,
 client_version bigint not null default 0,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);

-- 3. Assets
create table if not exists public.assets (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 name text not null,
 type text not null,
 purchase_value numeric(18,2) not null default 0,
 current_value numeric(18,2) not null default 0,
 purchase_date date,
 client_version bigint not null default 0,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);

-- 4. Liabilities
create table if not exists public.liabilities (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 name text not null,
 original_amount numeric(18,2) not null default 0,
 outstanding_amount numeric(18,2) not null default 0,
 client_version bigint not null default 0,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);

-- 5. Goals
create table if not exists public.goals (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 name text not null,
 target numeric(18,2) not null,
 current numeric(18,2) not null default 0,
 deadline date,
 client_version bigint not null default 0,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);

-- 6. Budgets
create table if not exists public.budgets (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 category text not null,
 monthly_limit numeric(18,2) not null,
 rollover boolean not null default false,
 client_version bigint not null default 0,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);

-- 7. Net Worth Snapshots
create table if not exists public.net_worth_snapshots (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 snapshot_date date not null,
 net_worth numeric(18,2) not null,
 assets numeric(18,2) not null,
 liabilities numeric(18,2) not null,
 created_at timestamptz not null default now()
);

-- 8. Holdings
create table if not exists public.holdings (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 symbol text not null,
 name text not null,
 quantity numeric(24,8) not null,
 average_cost numeric(18,4) not null,
 current_price numeric(18,4) not null,
 asset_class text not null,
 currency text not null default 'INR',
 client_version bigint not null default 0,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);

-- 9. Recurring Rules
create table if not exists public.recurring_rules (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 name text not null,
 account_id uuid references public.accounts(id) on delete set null,
 amount numeric(18,2) not null,
 type text not null,
 category text not null,
 merchant text,
 frequency text not null,
 next_run timestamptz not null,
 active boolean not null default true,
 client_version bigint not null default 0,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);

-- 10. Investment Transactions
create table if not exists public.investment_transactions (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 holding_id uuid references public.holdings(id) on delete cascade,
 transaction_date timestamptz not null,
 type text not null,
 quantity numeric(24,8) not null default 0,
 price numeric(18,4) not null default 0,
 fees numeric(18,2) not null default 0,
 note text,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);

-- 11. Financial Connections (Metadata only)
create table if not exists public.financial_connections (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 provider text not null,
 provider_connection_id text not null,
 status text not null default 'active',
 institution_name text,
 last_synced_at timestamptz,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 unique(user_id,provider,provider_connection_id)
);

-- Enable RLS on all user tables
alter table public.accounts enable row level security;
alter table public.transactions enable row level security;
alter table public.assets enable row level security;
alter table public.liabilities enable row level security;
alter table public.goals enable row level security;
alter table public.budgets enable row level security;
alter table public.net_worth_snapshots enable row level security;
alter table public.holdings enable row level security;
alter table public.recurring_rules enable row level security;
alter table public.investment_transactions enable row level security;
alter table public.financial_connections enable row level security;

-- Owner-scoped RLS policies
do $$
begin
  if not exists (select 1 from pg_policies where policyname = 'own accounts') then
    create policy "own accounts" on public.accounts for all using(auth.uid()=user_id) with check(auth.uid()=user_id);
  end if;
  if not exists (select 1 from pg_policies where policyname = 'own transactions') then
    create policy "own transactions" on public.transactions for all using(auth.uid()=user_id) with check(auth.uid()=user_id);
  end if;
  if not exists (select 1 from pg_policies where policyname = 'own assets') then
    create policy "own assets" on public.assets for all using(auth.uid()=user_id) with check(auth.uid()=user_id);
  end if;
  if not exists (select 1 from pg_policies where policyname = 'own liabilities') then
    create policy "own liabilities" on public.liabilities for all using(auth.uid()=user_id) with check(auth.uid()=user_id);
  end if;
  if not exists (select 1 from pg_policies where policyname = 'own goals') then
    create policy "own goals" on public.goals for all using(auth.uid()=user_id) with check(auth.uid()=user_id);
  end if;
  if not exists (select 1 from pg_policies where policyname = 'own budgets') then
    create policy "own budgets" on public.budgets for all using(auth.uid()=user_id) with check(auth.uid()=user_id);
  end if;
  if not exists (select 1 from pg_policies where policyname = 'own snapshots') then
    create policy "own snapshots" on public.net_worth_snapshots for all using(auth.uid()=user_id) with check(auth.uid()=user_id);
  end if;
  if not exists (select 1 from pg_policies where policyname = 'own holdings') then
    create policy "own holdings" on public.holdings for all using(auth.uid()=user_id) with check(auth.uid()=user_id);
  end if;
  if not exists (select 1 from pg_policies where policyname = 'own recurring rules') then
    create policy "own recurring rules" on public.recurring_rules for all using(auth.uid()=user_id) with check(auth.uid()=user_id);
  end if;
  if not exists (select 1 from pg_policies where policyname = 'own investment transactions') then
    create policy "own investment transactions" on public.investment_transactions for all using(auth.uid()=user_id) with check(auth.uid()=user_id);
  end if;
  if not exists (select 1 from pg_policies where policyname = 'own financial connections') then
    create policy "own financial connections" on public.financial_connections for all using(auth.uid()=user_id) with check(auth.uid()=user_id);
  end if;
end $$;

-- Indexes for performance and uniqueness
create unique index if not exists transactions_external_id_per_account on public.transactions(account_id,external_id) where external_id is not null;
create unique index if not exists snapshots_user_date on public.net_worth_snapshots(user_id,snapshot_date);
create index if not exists transactions_user_date_idx on public.transactions(user_id,transaction_date desc);
create index if not exists accounts_user_idx on public.accounts(user_id);
create index if not exists assets_user_idx on public.assets(user_id);
create index if not exists liabilities_user_idx on public.liabilities(user_id);
create index if not exists goals_user_idx on public.goals(user_id);
create index if not exists budgets_user_idx on public.budgets(user_id);
create index if not exists holdings_user_idx on public.holdings(user_id);
create index if not exists recurring_user_idx on public.recurring_rules(user_id);
create index if not exists transactions_user_version_idx on public.transactions(user_id,client_version);
create index if not exists accounts_user_version_idx on public.accounts(user_id,client_version);
