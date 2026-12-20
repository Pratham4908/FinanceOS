-- Run in Supabase SQL editor against staging.
select table_name
from information_schema.tables
where table_schema='public'
  and table_name in (
    'accounts','transactions','assets','liabilities','goals','budgets',
    'holdings','recurring_rules','investment_transactions','financial_connections',
    'fixed_deposits','savings_sweeps','custom_categories','documents',
    'user_preferences','sms_sender_rules','sms_sync_logs','reconciliation_links',
    'listening_schedules','ai_analyses','ai_interaction_sessions','audit_logs'
  )
order by table_name;

select schemaname,tablename,rowsecurity
from pg_tables
where schemaname='public'
  and tablename in (
    'accounts','transactions','assets','liabilities','goals','budgets',
    'holdings','recurring_rules','investment_transactions','financial_connections',
    'fixed_deposits','savings_sweeps','custom_categories','documents',
    'user_preferences','sms_sender_rules','sms_sync_logs','reconciliation_links',
    'listening_schedules','ai_analyses','ai_interaction_sessions','audit_logs'
  )
order by tablename;

select policyname,tablename,cmd,roles
from pg_policies
where schemaname='public'
  and tablename in (
    'accounts','transactions','assets','liabilities','goals','budgets',
    'holdings','recurring_rules','investment_transactions','financial_connections',
    'fixed_deposits','savings_sweeps','custom_categories','documents',
    'user_preferences','sms_sender_rules','sms_sync_logs','reconciliation_links',
    'listening_schedules','ai_analyses','ai_interaction_sessions','audit_logs'
  )
order by tablename,policyname;

-- Inspect columns expected by the app.
select table_name,column_name,data_type
from information_schema.columns
where table_schema='public'
  and table_name in (
    'accounts','transactions','assets','liabilities','goals','budgets',
    'holdings','recurring_rules','investment_transactions','fixed_deposits',
    'savings_sweeps','documents','user_preferences'
  )
order by table_name,ordinal_position;
