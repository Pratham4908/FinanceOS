-- Migration: 20261207000001_financeos_v2_upgrade.sql
-- FinanceOS 2.0 Schema, RLS Hardening, Performance Indexes, and New Feature Tables
-- Follows Postgres & Supabase best practices:
--   * Strict RLS enabled on every public table
--   * Policies scoped explicitly to `authenticated` using `(select auth.uid()) = user_id`
--   * Explicit USING and WITH CHECK clauses on every write policy
--   * Idempotent DDL (`if not exists`) to preserve existing data

-- 1. Extend existing tables with FinanceOS 2.0 columns
alter table if exists public.accounts
  add column if not exists archived boolean not null default false,
  add column if not exists account_number_last4 text;

alter table if exists public.budgets
  add column if not exists unused_action text not null default 'carry_over';

alter table if exists public.transactions
  add column if not exists tags jsonb not null default '[]'::jsonb,
  add column if not exists language text,
  add column if not exists confidence numeric(4,2),
  add column if not exists reconciliation_status text;

-- 2. Fixed Deposits
create table if not exists public.fixed_deposits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  bank_name text not null,
  account_number_last4 text,
  deposit_amount numeric(18,2) not null,
  interest_rate numeric(6,3) not null,
  compounding_frequency text not null default 'quarterly',
  start_date date not null,
  tenure_months integer not null,
  maturity_date date not null,
  maturity_amount numeric(18,2) not null,
  periodic_payout_amount numeric(18,2),
  auto_renewal boolean not null default false,
  payout_option text not null default 'cumulative',
  tax_saver_80c boolean not null default false,
  notes text,
  client_version bigint not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3. Monthly Savings Sweeps
create table if not exists public.savings_sweeps (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  sweep_month text not null,
  swept_at timestamptz not null default now(),
  total_swept numeric(18,2) not null default 0,
  breakdown jsonb not null default '[]'::jsonb,
  destination_account_id uuid references public.accounts(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 4. Custom Categories
create table if not exists public.custom_categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  kind text not null default 'expense',
  subcategories jsonb not null default '[]'::jsonb,
  keywords jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 5. Documents Metadata (binary blobs stay in private storage / local sandbox)
create table if not exists public.documents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  category text not null default 'General',
  mime_type text,
  storage_path text,
  file_size bigint,
  linked_transaction_id uuid references public.transactions(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 6. User Preferences (non-secret app preferences)
create table if not exists public.user_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  theme_mode text not null default 'system',
  hide_balances boolean not null default false,
  sms_auto_import_enabled boolean not null default false,
  sms_strict_sender_verification boolean not null default true,
  reconciliation_window_minutes integer not null default 180,
  notification_prefs jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- 7. SMS Sender Rules
create table if not exists public.sms_sender_rules (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  sender_id text not null,
  rule_type text not null check (rule_type in ('trusted', 'blocked')),
  label text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, sender_id)
);

-- 8. SMS Sync Telemetry Logs (minimized counts, never raw SMS OTPs)
create table if not exists public.sms_sync_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  sync_trigger text not null,
  scanned_count integer not null default 0,
  imported_count integer not null default 0,
  duplicate_count integer not null default 0,
  held_for_review_count integer not null default 0,
  rejected_count integer not null default 0,
  status text not null,
  summary text,
  created_at timestamptz not null default now()
);

-- 9. Voice + SMS Reconciliation Links & Audit
create table if not exists public.reconciliation_links (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  voice_transaction_id text not null,
  sms_transaction_id text,
  sms_reference text,
  action text not null,
  amount numeric(18,2) not null,
  note text,
  created_at timestamptz not null default now()
);

-- 10. Background Voice Listening Schedules
create table if not exists public.listening_schedules (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  label text not null,
  start_hour smallint not null,
  start_minute smallint not null,
  end_hour smallint not null,
  end_minute smallint not null,
  days_of_week jsonb not null default '[1,2,3,4,5,6,0]'::jsonb,
  enabled boolean not null default true,
  language text not null default 'auto',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 11. AI Usage Telemetry (zero credentials or PII stored)
create table if not exists public.ai_analyses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  task_type text not null,
  provider text not null,
  status text not null,
  created_at timestamptz not null default now()
);

-- 12. Security & Financial Audit Logs
create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  event_type text not null,
  entity text,
  entity_id text,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- 13. Performance & Foreign-Key Indexes
create index if not exists idx_accounts_user_id on public.accounts(user_id);
create index if not exists idx_transactions_user_date on public.transactions(user_id, transaction_date desc);
create index if not exists idx_transactions_user_external_id on public.transactions(user_id, external_id) where external_id is not null;
create index if not exists idx_budgets_user_id on public.budgets(user_id);
create index if not exists idx_goals_user_id on public.goals(user_id);
create index if not exists idx_fixed_deposits_user_id on public.fixed_deposits(user_id);
create index if not exists idx_savings_sweeps_user_id on public.savings_sweeps(user_id);
create index if not exists idx_custom_categories_user_id on public.custom_categories(user_id);
create index if not exists idx_documents_user_id on public.documents(user_id);
create index if not exists idx_sms_sender_rules_user_id on public.sms_sender_rules(user_id);
create index if not exists idx_sms_sync_logs_user_created on public.sms_sync_logs(user_id, created_at desc);
create index if not exists idx_reconciliation_links_user_id on public.reconciliation_links(user_id);
create index if not exists idx_listening_schedules_user_id on public.listening_schedules(user_id);
create index if not exists idx_ai_analyses_user_created on public.ai_analyses(user_id, created_at desc);
create index if not exists idx_audit_logs_user_created on public.audit_logs(user_id, created_at desc);

-- 14. Enable Strict Row-Level Security on Every Table
alter table public.fixed_deposits enable row level security;
alter table public.savings_sweeps enable row level security;
alter table public.custom_categories enable row level security;
alter table public.documents enable row level security;
alter table public.user_preferences enable row level security;
alter table public.sms_sender_rules enable row level security;
alter table public.sms_sync_logs enable row level security;
alter table public.reconciliation_links enable row level security;
alter table public.listening_schedules enable row level security;
alter table public.ai_analyses enable row level security;
alter table public.audit_logs enable row level security;

-- 15. Owner-Scoped Policies (`(select auth.uid()) = user_id`, TO authenticated)
do $$
declare
  tbl text;
begin
  foreach tbl in array array[
    'fixed_deposits',
    'savings_sweeps',
    'custom_categories',
    'documents',
    'user_preferences',
    'sms_sender_rules',
    'sms_sync_logs',
    'reconciliation_links',
    'listening_schedules',
    'ai_analyses',
    'audit_logs'
  ]
  loop
    execute format('drop policy if exists %I_owner_all on public.%I', tbl, tbl);
    execute format(
      'create policy %I_owner_all on public.%I for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)',
      tbl, tbl
    );
  end loop;
end $$;
