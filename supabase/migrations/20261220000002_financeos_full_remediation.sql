-- Migration: 20261220000002_financeos_full_remediation.sql
-- Comprehensive Functional & Sync Remediation:
--   1. Add recurring_rules.anchor_day and backfill monthly/yearly anchors (AUD-015)
--   2. Enforce stale client_version conflict checks cleanly on all versioned tables (AUD-038)
--   3. Preserve account_number_last4 index / normalization parity (AUD-038)

alter table if exists public.recurring_rules
  add column if not exists anchor_day integer;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'recurring_rules_anchor_day_check'
      and conrelid = 'public.recurring_rules'::regclass
  ) then
    alter table public.recurring_rules
      add constraint recurring_rules_anchor_day_check
      check (anchor_day is null or (anchor_day >= 1 and anchor_day <= 31));
  end if;
exception when undefined_table then
  null;
end $$;

update public.recurring_rules
set anchor_day = extract(day from (next_run at time zone 'UTC'))::integer
where anchor_day is null
  and next_run is not null
  and frequency in ('monthly', 'yearly');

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

  if coalesce(NEW.client_version, OLD.client_version, 0) < coalesce(OLD.client_version, 0) then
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
    'fixed_deposits',
    'investment_transactions',
    'savings_sweeps'
  ]
  loop
    execute format('drop trigger if exists trg_%I_version_guard on public.%I', tbl, tbl);
    execute format(
      'create trigger trg_%I_version_guard before insert or update on public.%I for each row execute function public.reject_stale_finance_version()',
      tbl, tbl
    );
  end loop;
end $$;
