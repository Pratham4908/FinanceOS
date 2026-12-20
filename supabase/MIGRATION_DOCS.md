# FinanceOS 2.0 Database & Migration Documentation

## Migrations Added
- [20261207000001_financeos_v2_upgrade.sql](file:///c:/FinanceOS%20final/FinanceOS/supabase/migrations/20261207000001_financeos_v2_upgrade.sql)
- [20261219000001_financeos_audit_fixes.sql](file:///c:/FinanceOS%20final/FinanceOS/supabase/migrations/20261219000001_financeos_audit_fixes.sql)
- [20261220000001_financeos_complete_remediation.sql](file:///c:/FinanceOS%20final/FinanceOS/supabase/migrations/20261220000001_financeos_complete_remediation.sql)

## Changes Summary
1. **Extended Existing Tables**:
   - `public.accounts`: `archived`, `account_number_last4`, `is_deleted`, `deleted_at`
   - `public.budgets`: `unused_action`
   - `public.transactions`: `tags` (`jsonb`), `language`, `confidence`, `reconciliation_status`, `receipt_uri`, `note`, `currency`, `is_deleted`, `deleted_at`
2. **Added Missing Core & V2 Tables**:
   - `fixed_deposits`, `savings_sweeps`, `custom_categories`, `documents`, `user_preferences`, `sms_sender_rules`, `sms_sync_logs`, `reconciliation_links`, `listening_schedules`, `ai_analyses`, `audit_logs`.
3. **Security, RLS & Conflict Enforcement**:
   - Row-Level Security enabled on every table with `(select auth.uid()) = user_id` scoped to `authenticated`.
   - Fixed user-scoped unique index `idx_transactions_user_external_id_unique` so `null` `account_id` never collides across users.
   - Added `touch_finance_updated_at()` trigger across all mutable tables and updated `reject_stale_finance_version()` to raise SQLSTATE `40001` on stale updates.
   - Enabled `supabase_realtime` idempotently on non-secret finance tables.
   - No `service_role` keys or raw credentials stored in client code.
4. **Hardened RPC Function (`supabase/sync-server.sql`)**:
   - Fixed `upsert_versioned_transaction` parameter `p_id` to `uuid` and set explicit `search_path = public, pg_temp`.
5. **Indexes**:
   - Added B-tree indexes across all `user_id` foreign keys plus partial unique/lookup index `(user_id, external_id)` and descending date index `(user_id, transaction_date desc)`.

## Deploying to Hosted Supabase Project
1. Link your FinanceOS project (`amrdtpeawuyrkvgorvfo`): `supabase link --project-ref amrdtpeawuyrkvgorvfo`
2. Apply migrations cleanly: `supabase db push`
3. Deploy Edge Functions: `supabase functions deploy delete-account` and `supabase functions deploy financial-provider`
