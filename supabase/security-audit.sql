-- Finance OS production RLS audit helpers.
-- Run after the base schema. Review policies in Supabase SQL editor.
alter table if exists public.financial_connections enable row level security;
create index if not exists transactions_user_date_idx on public.transactions(user_id,transaction_date desc);
create index if not exists accounts_user_idx on public.accounts(user_id);
create index if not exists assets_user_idx on public.assets(user_id);
create index if not exists liabilities_user_idx on public.liabilities(user_id);
create index if not exists goals_user_idx on public.goals(user_id);
create index if not exists budgets_user_idx on public.budgets(user_id);
create index if not exists holdings_user_idx on public.holdings(user_id);
create index if not exists recurring_user_idx on public.recurring_rules(user_id);

-- Never expose provider access tokens from a client-readable table.
-- Provider secrets must remain in a secure backend secret manager.
