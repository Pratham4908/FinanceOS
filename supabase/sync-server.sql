-- Server-side conflict helper.
-- The mobile client must not be trusted to overwrite a newer version.
create or replace function public.upsert_versioned_transaction(
 p_id uuid,p_amount numeric,p_type text,p_category text,p_merchant text,
 p_transaction_date timestamptz,p_client_version bigint
) returns boolean
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
declare uid uuid := auth.uid();
begin
 if uid is null then raise exception 'not authenticated'; end if;
 insert into public.transactions(
  id,user_id,amount,type,category,merchant,transaction_date,client_version
 ) values(
  p_id,uid,p_amount,p_type,p_category,p_merchant,p_transaction_date,p_client_version
 )
 on conflict(id) do update set
  amount=excluded.amount,
  type=excluded.type,
  category=excluded.category,
  merchant=excluded.merchant,
  transaction_date=excluded.transaction_date,
  client_version=excluded.client_version
 where public.transactions.user_id=uid
   and public.transactions.client_version < excluded.client_version;
 return true;
end $$;

-- Realtime publication must be enabled deliberately in Supabase dashboard/schema.
-- Do not expose provider credential tables through realtime.
