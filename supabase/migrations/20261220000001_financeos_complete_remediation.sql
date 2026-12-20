-- Migration: 20261220000001_financeos_complete_remediation.sql
-- Comprehensive Backend & Security Remediation:
--   1. Complete missing columns on public.documents and soft-delete tombstones across sync tables
--   2. Deduplicate budgets per user/category and enforce unique index & unused_action check
--   3. Remove duplicate B-tree indexes and add hot-path sync/tombstone indexes
--   4. Add public.ai_interaction_sessions for server-side Gemini previousInteractionId ownership checks
--   5. Provision private 'finance-vault' Storage bucket & owner-scoped storage.objects RLS
--   6. Fix reject_stale_finance_version() INSERT bug and attach version guard triggers
--   7. Upgrade upsert_versioned_transaction() to drop any legacy text overload and cover all columns

-- 1. Documents schema parity + soft-delete tombstones across sync tables
alter table if exists public.documents
  add column if not exists file_name text,
  add column if not exists amount numeric(18,2),
  add column if not exists document_date date,
  add column if not exists notes text,
  add column if not exists is_deleted boolean not null default false,
  add column if not exists deleted_at timestamptz;

alter table if exists public.investment_transactions
  add column if not exists client_version bigint not null default 0;

alter table if exists public.savings_sweeps
  add column if not exists client_version bigint not null default 0;

do $$
declare
  tbl text;
begin
  foreach tbl in array array[
    'assets',
    'liabilities',
    'goals',
    'budgets',
    'holdings',
    'recurring_rules',
    'investment_transactions',
    'fixed_deposits',
    'savings_sweeps',
    'custom_categories'
  ]
  loop
    execute format(
      'alter table if exists public.%I add column if not exists is_deleted boolean not null default false, add column if not exists deleted_at timestamptz',
      tbl
    );
  end loop;
end $$;

-- 2. Budgets integrity: normalize legacy unused_action values, deduplicate categories, enforce uniqueness
update public.budgets
set unused_action = case
  when rollover = true then 'carry_over'
  else 'transfer_to_savings'
end
where unused_action is null
   or unused_action not in ('carry_over', 'transfer_to_savings');

alter table if exists public.budgets
  alter column unused_action set default 'transfer_to_savings';

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'budgets_unused_action_check'
      and conrelid = 'public.budgets'::regclass
  ) then
    alter table public.budgets
      add constraint budgets_unused_action_check
      check (unused_action in ('carry_over', 'transfer_to_savings'));
  end if;
exception when undefined_table then
  null;
end $$;

with ranked_budgets as (
  select
    id,
    row_number() over (
      partition by user_id, lower(trim(category))
      order by updated_at desc nulls last, created_at desc nulls last, id desc
    ) as rn
  from public.budgets
  where coalesce(is_deleted, false) = false
)
update public.budgets b
set is_deleted = true,
    deleted_at = coalesce(b.deleted_at, now()),
    updated_at = now()
from ranked_budgets r
where b.id = r.id
  and r.rn > 1;

create unique index if not exists idx_budgets_user_category_unique
  on public.budgets(user_id, lower(trim(category)))
  where coalesce(is_deleted, false) = false;

-- 3. Remove duplicate indexes created alongside 20261018110114 *_idx indexes and add delta/tombstone indexes
drop index if exists public.idx_accounts_user_id;
drop index if exists public.idx_transactions_user_date;
drop index if exists public.idx_budgets_user_id;
drop index if exists public.idx_goals_user_id;

create index if not exists idx_accounts_user_active on public.accounts(user_id, updated_at desc) where coalesce(is_deleted, false) = false;
create index if not exists idx_transactions_user_active_updated on public.transactions(user_id, updated_at desc) where coalesce(is_deleted, false) = false;
create index if not exists idx_fixed_deposits_user_updated on public.fixed_deposits(user_id, updated_at desc) where coalesce(is_deleted, false) = false;
create index if not exists idx_documents_user_updated on public.documents(user_id, updated_at desc) where coalesce(is_deleted, false) = false;

-- 4. Gemini server-side Interaction ownership tracking (prevents cross-user previousInteractionId IDOR)
create table if not exists public.ai_interaction_sessions (
  interaction_id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  model text,
  created_at timestamptz not null default now()
);

create index if not exists idx_ai_interaction_sessions_user_created
  on public.ai_interaction_sessions(user_id, created_at desc);

alter table public.ai_interaction_sessions enable row level security;

drop policy if exists ai_interaction_sessions_owner_all on public.ai_interaction_sessions;
create policy ai_interaction_sessions_owner_all
  on public.ai_interaction_sessions
  for all
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- 5. Private Supabase Storage bucket for receipt & document attachments (owner-scoped folders: <user_id>/...)
do $$
begin
  insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values (
    'finance-vault',
    'finance-vault',
    false,
    15728640,
    array['image/jpeg', 'image/png', 'image/webp', 'application/pdf', 'text/csv', 'application/json']
  )
  on conflict (id) do update set
    public = false,
    file_size_limit = 15728640;

  drop policy if exists finance_vault_owner_select on storage.objects;
  drop policy if exists finance_vault_owner_insert on storage.objects;
  drop policy if exists finance_vault_owner_update on storage.objects;
  drop policy if exists finance_vault_owner_delete on storage.objects;

  create policy finance_vault_owner_select
    on storage.objects for select
    to authenticated
    using (bucket_id = 'finance-vault' and (storage.foldername(name))[1] = (select auth.uid())::text);

  create policy finance_vault_owner_insert
    on storage.objects for insert
    to authenticated
    with check (bucket_id = 'finance-vault' and (storage.foldername(name))[1] = (select auth.uid())::text);

  create policy finance_vault_owner_update
    on storage.objects for update
    to authenticated
    using (bucket_id = 'finance-vault' and (storage.foldername(name))[1] = (select auth.uid())::text)
    with check (bucket_id = 'finance-vault' and (storage.foldername(name))[1] = (select auth.uid())::text);

  create policy finance_vault_owner_delete
    on storage.objects for delete
    to authenticated
    using (bucket_id = 'finance-vault' and (storage.foldername(name))[1] = (select auth.uid())::text);
exception when insufficient_privilege or undefined_table or undefined_function or invalid_schema_name then
  null;
end $$;

-- 6. Fix reject_stale_finance_version() INSERT bug and attach triggers
create or replace function public.reject_stale_finance_version()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  if TG_OP = 'INSERT' then
    NEW.client_version = greatest(coalesce(NEW.client_version, 1), 1);
    NEW.updated_at = now();
    return NEW;
  end if;

  if coalesce(NEW.client_version, 0) > 0
     and coalesce(OLD.client_version, 0) > 0
     and NEW.client_version < OLD.client_version then
    raise exception 'stale_version_conflict'
      using errcode = '40001',
            detail = format('incoming client_version %s is older than stored client_version %s', NEW.client_version, OLD.client_version);
  end if;

  NEW.client_version = greatest(
    coalesce(NEW.client_version, 0),
    coalesce(OLD.client_version, 0) + 1
  );
  NEW.updated_at = now();
  return NEW;
end $$;

do $$
declare
  tbl text;
begin
  foreach tbl in array array[
    'accounts',
    'transactions',
    'assets',
    'liabilities',
    'goals',
    'budgets',
    'holdings',
    'recurring_rules',
    'fixed_deposits'
  ]
  loop
    execute format('drop trigger if exists trg_%I_version_guard on public.%I', tbl, tbl);
    execute format(
      'create trigger trg_%I_version_guard before insert or update on public.%I for each row execute function public.reject_stale_finance_version()',
      tbl, tbl
    );
  end loop;
end $$;

-- 7. Drop any legacy overload of upsert_versioned_transaction and upgrade complete versioned upsert RPC
do $$
declare
  fn record;
begin
  for fn in
    select p.oid::regprocedure::text as sig
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname = 'upsert_versioned_transaction'
  loop
    execute format('drop function if exists %s', fn.sig);
  end loop;
end $$;

create or replace function public.upsert_versioned_transaction(
  p_id uuid,
  p_amount numeric,
  p_type text,
  p_category text,
  p_merchant text,
  p_transaction_date timestamptz,
  p_client_version bigint,
  p_account_id uuid default null,
  p_destination_account_id uuid default null,
  p_subcategory text default null,
  p_description text default null,
  p_note text default null,
  p_receipt_uri text default null,
  p_payment_method text default null,
  p_source text default 'manual',
  p_external_id text default null,
  p_tags jsonb default '[]'::jsonb,
  p_language text default null,
  p_confidence numeric default null,
  p_reconciliation_status text default null,
  p_currency text default 'INR',
  p_is_deleted boolean default false,
  p_deleted_at timestamptz default null
) returns boolean
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
declare
  uid uuid := auth.uid();
  affected integer := 0;
  resolved_id uuid := p_id;
begin
  if uid is null then
    raise exception 'not authenticated';
  end if;

  if p_external_id is not null and btrim(p_external_id) <> '' then
    select t.id into resolved_id
    from public.transactions t
    where t.user_id = uid
      and t.external_id = p_external_id
      and coalesce(t.is_deleted, false) = false
    limit 1;
    resolved_id := coalesce(resolved_id, p_id);
  end if;

  insert into public.transactions (
    id, user_id, account_id, destination_account_id, amount, type, category, subcategory,
    merchant, description, note, receipt_uri, payment_method, source, external_id, tags,
    language, confidence, reconciliation_status, currency, transaction_date, client_version,
    is_deleted, deleted_at, updated_at
  ) values (
    resolved_id, uid, p_account_id, p_destination_account_id, p_amount, p_type, p_category, p_subcategory,
    p_merchant, p_description, p_note, p_receipt_uri, p_payment_method, p_source, nullif(btrim(p_external_id), ''),
    coalesce(p_tags, '[]'::jsonb), p_language, p_confidence, p_reconciliation_status, coalesce(p_currency, 'INR'),
    p_transaction_date, greatest(coalesce(p_client_version, 1), 1),
    coalesce(p_is_deleted, false), p_deleted_at, now()
  )
  on conflict (id) do update set
    account_id = excluded.account_id,
    destination_account_id = excluded.destination_account_id,
    amount = excluded.amount,
    type = excluded.type,
    category = excluded.category,
    subcategory = excluded.subcategory,
    merchant = excluded.merchant,
    description = excluded.description,
    note = excluded.note,
    receipt_uri = excluded.receipt_uri,
    payment_method = excluded.payment_method,
    source = excluded.source,
    external_id = coalesce(excluded.external_id, public.transactions.external_id),
    tags = excluded.tags,
    language = excluded.language,
    confidence = excluded.confidence,
    reconciliation_status = excluded.reconciliation_status,
    currency = excluded.currency,
    transaction_date = excluded.transaction_date,
    client_version = greatest(excluded.client_version, public.transactions.client_version + 1),
    is_deleted = excluded.is_deleted,
    deleted_at = excluded.deleted_at,
    updated_at = now()
  where public.transactions.user_id = uid
    and public.transactions.client_version <= excluded.client_version;

  get diagnostics affected = row_count;
  return affected > 0;
end $$;
