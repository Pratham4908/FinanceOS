-- Provider connection metadata only.
-- Store provider tokens/secrets in a secure backend secret store, never in this table.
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
alter table public.financial_connections enable row level security;
drop policy if exists "own financial connections" on public.financial_connections;
drop policy if exists "financial_connections_owner_all" on public.financial_connections;
create policy "financial_connections_owner_all"
 on public.financial_connections
 for all
 to authenticated
 using ((select auth.uid()) = user_id)
 with check ((select auth.uid()) = user_id);
