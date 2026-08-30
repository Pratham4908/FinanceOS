-- Run in Supabase SQL editor against staging.
select table_name
from information_schema.tables
where table_schema='public'
  and table_name in ('accounts','transactions','assets','liabilities','goals','budgets','holdings','recurring_rules')
order by table_name;

select schemaname,tablename,rowsecurity
from pg_tables
where schemaname='public'
  and tablename in ('accounts','transactions','assets','liabilities','goals','budgets','holdings','recurring_rules')
order by tablename;

select policyname,tablename,cmd
from pg_policies
where schemaname='public'
  and tablename in ('accounts','transactions','assets','liabilities','goals','budgets','holdings','recurring_rules')
order by tablename,policyname;

-- Inspect columns expected by the app.
select table_name,column_name,data_type
from information_schema.columns
where table_schema='public'
  and table_name in ('accounts','transactions','assets','liabilities','goals','budgets','holdings','recurring_rules')
order by table_name,ordinal_position;
