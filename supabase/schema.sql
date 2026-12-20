-- Finance OS private schema + Phase 6 extensions.
create extension if not exists pgcrypto;

create table if not exists public.accounts (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
 name text not null,institution text,type text not null,balance numeric(18,2) not null default 0,currency text not null default 'INR',
 connected boolean not null default false,archived boolean not null default false,account_number_last4 text,
 last_synced_at timestamptz,is_deleted boolean not null default false,deleted_at timestamptz,
 client_version bigint not null default 0,created_at timestamptz not null default now(),updated_at timestamptz not null default now()
);
create table if not exists public.transactions (
 id uuid primary key default gen_random_uuid(),user_id uuid not null references auth.users(id) on delete cascade,
 account_id uuid references public.accounts(id) on delete set null,destination_account_id uuid references public.accounts(id) on delete set null,
 amount numeric(18,2) not null,type text not null,category text,subcategory text,merchant text,description text,note text,receipt_uri text,
 payment_method text,currency text not null default 'INR',transaction_date timestamptz not null,source text not null default 'manual',
 external_id text,tags jsonb not null default '[]'::jsonb,language text,confidence numeric(4,2),reconciliation_status text,
 is_deleted boolean not null default false,deleted_at timestamptz,client_version bigint not null default 0,
 created_at timestamptz not null default now(),updated_at timestamptz not null default now()
);
create table if not exists public.assets (
 id uuid primary key default gen_random_uuid(),user_id uuid not null references auth.users(id) on delete cascade,name text not null,type text not null,
 purchase_value numeric(18,2) not null default 0,current_value numeric(18,2) not null default 0,purchase_date date,created_at timestamptz not null default now(),updated_at timestamptz not null default now()
);
create table if not exists public.liabilities (
 id uuid primary key default gen_random_uuid(),user_id uuid not null references auth.users(id) on delete cascade,name text not null,
 original_amount numeric(18,2) not null default 0,outstanding_amount numeric(18,2) not null default 0,created_at timestamptz not null default now(),updated_at timestamptz not null default now()
);
create table if not exists public.goals (
 id uuid primary key default gen_random_uuid(),user_id uuid not null references auth.users(id) on delete cascade,name text not null,
 target numeric(18,2) not null,current numeric(18,2) not null default 0,deadline date,created_at timestamptz not null default now(),updated_at timestamptz not null default now()
);
create table if not exists public.budgets (
 id uuid primary key default gen_random_uuid(),user_id uuid not null references auth.users(id) on delete cascade,category text not null,
 monthly_limit numeric(18,2) not null,rollover boolean not null default false,unused_action text not null default 'carry_over',
 client_version bigint not null default 0,created_at timestamptz not null default now(),updated_at timestamptz not null default now()
);
create table if not exists public.net_worth_snapshots (
 id uuid primary key default gen_random_uuid(),user_id uuid not null references auth.users(id) on delete cascade,
 snapshot_date date not null,net_worth numeric(18,2) not null,assets numeric(18,2) not null,liabilities numeric(18,2) not null,created_at timestamptz not null default now()
);
create table if not exists public.holdings (
 id uuid primary key default gen_random_uuid(),user_id uuid not null references auth.users(id) on delete cascade,symbol text not null,name text not null,
 quantity numeric(24,8) not null,average_cost numeric(18,4) not null,current_price numeric(18,4) not null,
 asset_class text not null,currency text not null default 'INR',created_at timestamptz not null default now(),updated_at timestamptz not null default now()
);

alter table public.accounts enable row level security;
alter table public.transactions enable row level security;
alter table public.assets enable row level security;
alter table public.liabilities enable row level security;
alter table public.goals enable row level security;
alter table public.budgets enable row level security;
alter table public.net_worth_snapshots enable row level security;
alter table public.holdings enable row level security;

drop policy if exists "accounts_owner_all" on public.accounts;
drop policy if exists "transactions_owner_all" on public.transactions;
drop policy if exists "assets_owner_all" on public.assets;
drop policy if exists "liabilities_owner_all" on public.liabilities;
drop policy if exists "goals_owner_all" on public.goals;
drop policy if exists "budgets_owner_all" on public.budgets;
drop policy if exists "net_worth_snapshots_owner_all" on public.net_worth_snapshots;
drop policy if exists "holdings_owner_all" on public.holdings;

create policy "accounts_owner_all" on public.accounts for all to authenticated using((select auth.uid())=user_id) with check((select auth.uid())=user_id);
create policy "transactions_owner_all" on public.transactions for all to authenticated using((select auth.uid())=user_id) with check((select auth.uid())=user_id);
create policy "assets_owner_all" on public.assets for all to authenticated using((select auth.uid())=user_id) with check((select auth.uid())=user_id);
create policy "liabilities_owner_all" on public.liabilities for all to authenticated using((select auth.uid())=user_id) with check((select auth.uid())=user_id);
create policy "goals_owner_all" on public.goals for all to authenticated using((select auth.uid())=user_id) with check((select auth.uid())=user_id);
create policy "budgets_owner_all" on public.budgets for all to authenticated using((select auth.uid())=user_id) with check((select auth.uid())=user_id);
create policy "net_worth_snapshots_owner_all" on public.net_worth_snapshots for all to authenticated using((select auth.uid())=user_id) with check((select auth.uid())=user_id);
create policy "holdings_owner_all" on public.holdings for all to authenticated using((select auth.uid())=user_id) with check((select auth.uid())=user_id);

create unique index if not exists idx_transactions_user_external_id_unique on public.transactions(user_id,external_id) where external_id is not null and coalesce(is_deleted,false)=false;
create unique index if not exists snapshots_user_date on public.net_worth_snapshots(user_id,snapshot_date);


create table if not exists public.recurring_rules (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
 name text not null, account_id uuid references public.accounts(id) on delete set null, amount numeric(18,2) not null,
 type text not null, category text not null, merchant text, frequency text not null, next_run timestamptz not null,
 active boolean not null default true, is_deleted boolean not null default false, deleted_at timestamptz, client_version bigint not null default 0,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
alter table public.recurring_rules enable row level security;
drop policy if exists "recurring_rules_owner_all" on public.recurring_rules;
create policy "recurring_rules_owner_all" on public.recurring_rules for all to authenticated using((select auth.uid())=user_id) with check((select auth.uid())=user_id);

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
 is_deleted boolean not null default false,
 deleted_at timestamptz,
 client_version bigint not null default 0,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);

alter table public.investment_transactions enable row level security;

drop policy if exists "investment_transactions_owner_all" on public.investment_transactions;
create policy "investment_transactions_owner_all"
on public.investment_transactions
for all to authenticated
using((select auth.uid())=user_id)
with check((select auth.uid())=user_id);

