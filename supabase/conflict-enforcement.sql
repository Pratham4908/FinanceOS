-- Generic versioning trigger: reject stale client writes without breaking INSERTs.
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

  if coalesce(NEW.client_version, 0) > 0
     and coalesce(OLD.client_version, 0) > 0
     and NEW.client_version < OLD.client_version then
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
