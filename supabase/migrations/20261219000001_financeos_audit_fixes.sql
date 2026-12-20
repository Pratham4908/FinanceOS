-- Migration: 20261219000001_financeos_audit_fixes.sql
-- Audit Remediation Migration:
--   1. Add missing columns needed by client sync & storage (receipt_uri, note, currency, soft-delete tombstones)
--   2. Harden RLS on all init tables (TO authenticated, (select auth.uid()) = user_id)
--   3. Fix external_id deduplication index to be strictly user-scoped when account_id is null
--   4. Add missing FK and user_id indexes for Postgres query performance
--   5. Attach updated_at trigger consistently across all mutable user tables
--   6. Upgrade reject_stale_finance_version() and upsert_versioned_transaction()
--   7. Enable supabase_realtime publication idempotently for user finance tables

-- 1. Missing columns
alter table if exists public.transactions
  add column if not exists receipt_uri text,
  add column if not exists note text,
  add column if not exists currency text not null default 'INR',
  add column if not exists is_deleted boolean not null default false,
  add column if not exists deleted_at timestamptz;

alter table if exists public.accounts
  add column if not exists is_deleted boolean not null default false,
  add column if not exists deleted_at timestamptz;

-- 2. Harden RLS on base tables from 20261018110114_financeos_init.sql
do $$
declare
  rec record;
begin
  for rec in
    select * from (values
      ('accounts', 'own accounts'),
      ('transactions', 'own transactions'),
      ('assets', 'own assets'),
      ('liabilities', 'own liabilities'),
      ('goals', 'own goals'),
      ('budgets', 'own budgets'),
      ('net_worth_snapshots', 'own snapshots'),
      ('holdings', 'own holdings'),
      ('recurring_rules', 'own recurring rules'),
      ('investment_transactions', 'own investment transactions'),
      ('financial_connections', 'own financial connections')
    ) as t(tbl, old_pol)
  loop
    execute format('drop policy if exists %I on public.%I', rec.old_pol, rec.tbl);
    execute format('drop policy if exists %I_owner_all on public.%I', rec.tbl, rec.tbl);
    execute format(
      'create policy %I_owner_all on public.%I for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)',
      rec.tbl, rec.tbl
    );
  end loop;
end $$;

-- 3. Fix external_id uniqueness index to be strictly user-scoped (handles null account_id safely)
drop index if exists public.transactions_external_id_per_account;
drop index if exists public.idx_transactions_user_external_id;
create unique index if not exists idx_transactions_user_external_id_unique
  on public.transactions(user_id, external_id)
  where external_id is not null and coalesce(is_deleted, false) = false;

-- 4. Missing FK and user_id indexes
create index if not exists idx_transactions_account_id on public.transactions(account_id) where account_id is not null;
create index if not exists idx_transactions_dest_account_id on public.transactions(destination_account_id) where destination_account_id is not null;
create index if not exists idx_recurring_rules_account_id on public.recurring_rules(account_id) where account_id is not null;
create index if not exists idx_investment_transactions_user_id on public.investment_transactions(user_id);
create index if not exists idx_investment_transactions_holding_id on public.investment_transactions(holding_id) where holding_id is not null;
create index if not exists idx_financial_connections_user_id on public.financial_connections(user_id);
create index if not exists idx_documents_linked_tx_id on public.documents(linked_transaction_id) where linked_transaction_id is not null;
create index if not exists idx_savings_sweeps_dest_account_id on public.savings_sweeps(destination_account_id) where destination_account_id is not null;
create unique index if not exists idx_savings_sweeps_user_month on public.savings_sweeps(user_id, sweep_month);

-- 5. Shared updated_at trigger across mutable tables
create or replace function public.touch_finance_updated_at()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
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
    'investment_transactions',
    'financial_connections',
    'fixed_deposits',
    'savings_sweeps',
    'custom_categories',
    'documents',
    'user_preferences',
    'sms_sender_rules',
    'listening_schedules'
  ]
  loop
    execute format('drop trigger if exists trg_%I_updated_at on public.%I', tbl, tbl);
    execute format(
      'create trigger trg_%I_updated_at before update on public.%I for each row execute function public.touch_finance_updated_at()',
      tbl, tbl
    );
  end loop;
end $$;

-- 6. Conflict enforcement: raise SQLSTATE 40001 on stale client_version instead of silently returning OLD
create or replace function public.reject_stale_finance_version()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  if TG_OP = 'UPDATE' and coalesce(NEW.client_version, 0) < coalesce(OLD.client_version, 0) then
    raise exception 'stale_version_conflict'
      using errcode = '40001',
            detail = format('incoming client_version %s is older than stored client_version %s', NEW.client_version, OLD.client_version);
  end if;
  if TG_OP in ('INSERT', 'UPDATE') then
    NEW.client_version = greatest(
      coalesce(NEW.client_version, 0),
      coalesce(OLD.client_version, 0) + case when TG_OP = 'UPDATE' then 1 else 0 end
    );
    NEW.updated_at = now();
  end if;
  return NEW;
end $$;

-- Versioned transaction upsert helper with explicit affected-row boolean result
create or replace function public.upsert_versioned_transaction(
  p_id uuid,
  p_amount numeric,
  p_type text,
  p_category text,
  p_merchant text,
  p_transaction_date timestamptz,
  p_client_version bigint,
  p_account_id uuid default null,
  p_description text default null,
  p_note text default null,
  p_source text default 'manual',
  p_external_id text default null,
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
begin
  if uid is null then
    raise exception 'not authenticated';
  end if;

  insert into public.transactions (
    id, user_id, account_id, amount, type, category, merchant, description, note,
    source, external_id, currency, transaction_date, client_version, is_deleted, deleted_at, updated_at
  ) values (
    p_id, uid, p_account_id, p_amount, p_type, p_category, p_merchant, p_description, p_note,
    p_source, p_external_id, p_currency, p_transaction_date, greatest(coalesce(p_client_version, 1), 1),
    coalesce(p_is_deleted, false), p_deleted_at, now()
  )
  on conflict (id) do update set
    account_id = excluded.account_id,
    amount = excluded.amount,
    type = excluded.type,
    category = excluded.category,
    merchant = excluded.merchant,
    description = excluded.description,
    note = excluded.note,
    source = excluded.source,
    external_id = excluded.external_id,
    currency = excluded.currency,
    transaction_date = excluded.transaction_date,
    client_version = excluded.client_version,
    is_deleted = excluded.is_deleted,
    deleted_at = excluded.deleted_at,
    updated_at = now()
  where public.transactions.user_id = uid
    and public.transactions.client_version < excluded.client_version;

  get diagnostics affected = row_count;
  return affected > 0;
end $$;

-- 7. Idempotently enable Realtime for non-secret user finance tables
do $$
declare
  tbl text;
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    foreach tbl in array array[
      'accounts',
      'transactions',
      'assets',
      'liabilities',
      'goals',
      'budgets',
      'holdings',
      'recurring_rules',
      'investment_transactions',
      'fixed_deposits',
      'savings_sweeps',
      'documents',
      'custom_categories',
      'user_preferences'
    ]
    loop
      if not exists (
        select 1
        from pg_publication_tables
        where pubname = 'supabase_realtime'
          and schemaname = 'public'
          and tablename = tbl
      ) then
        execute format('alter publication supabase_realtime add table public.%I', tbl);
      end if;
    end loop;
  end if;
exception when insufficient_privilege or undefined_object then
  null;
end $$;
