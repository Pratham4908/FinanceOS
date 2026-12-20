-- Server-side conflict helper.
-- The mobile client must not be trusted to overwrite a newer version.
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
  if uid is null then raise exception 'not authenticated'; end if;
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

-- Realtime publication must be enabled deliberately in Supabase dashboard/schema.
-- Do not expose provider credential tables through realtime.
