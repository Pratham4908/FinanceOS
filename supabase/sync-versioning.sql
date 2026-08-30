-- Versioning support for conflict-aware synchronization.
-- Apply after confirming these columns do not already exist in your production schema.
alter table if exists public.accounts add column if not exists client_version bigint not null default 0;
alter table if exists public.transactions add column if not exists client_version bigint not null default 0;
alter table if exists public.assets add column if not exists client_version bigint not null default 0;
alter table if exists public.liabilities add column if not exists client_version bigint not null default 0;
alter table if exists public.goals add column if not exists client_version bigint not null default 0;
alter table if exists public.budgets add column if not exists client_version bigint not null default 0;
alter table if exists public.holdings add column if not exists client_version bigint not null default 0;
alter table if exists public.recurring_rules add column if not exists client_version bigint not null default 0;

create index if not exists transactions_user_version_idx on public.transactions(user_id,client_version);
create index if not exists accounts_user_version_idx on public.accounts(user_id,client_version);
