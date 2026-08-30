-- Verify user ownership before production sync.
-- Every table accessed by the sync layer must have RLS enabled and user_id policies.
alter table if exists public.accounts enable row level security;
alter table if exists public.transactions enable row level security;
alter table if exists public.assets enable row level security;
alter table if exists public.liabilities enable row level security;
alter table if exists public.goals enable row level security;
alter table if exists public.budgets enable row level security;
alter table if exists public.holdings enable row level security;
alter table if exists public.recurring_rules enable row level security;

create index if not exists recurring_rules_user_next_run_idx on public.recurring_rules(user_id,next_run);
create index if not exists holdings_user_symbol_idx on public.holdings(user_id,symbol);
