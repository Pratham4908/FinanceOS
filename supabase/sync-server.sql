-- Server-side conflict helper.
-- Drops any legacy overload and handles all transaction fields and external_id dedupe.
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
  if uid is null then raise exception 'not authenticated'; end if;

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
