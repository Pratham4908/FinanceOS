-- Generic versioning trigger: reject stale client writes.
-- Review each table's existing update/upsert policies before enabling in production.
create or replace function public.reject_stale_finance_version()
returns trigger
language plpgsql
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

-- Apply only after reviewing schema/policies:
-- create trigger transactions_version_guard before update on public.transactions
-- for each row execute function public.reject_stale_finance_version();
