# FinanceOS 2.0 Database & Migration Documentation

## Migration Added
- [20261207000001_financeos_v2_upgrade.sql](file:///c:/FinanceOS%20final/FinanceOS/supabase/migrations/20261207000001_financeos_v2_upgrade.sql)

## Changes Summary
1. **Extended Existing Tables**:
   - `public.accounts`: `archived`, `account_number_last4`
   - `public.budgets`: `unused_action`
   - `public.transactions`: `tags` (`jsonb`), `language`, `confidence`, `reconciliation_status`
2. **Added Missing Core & V2 Tables**:
   - `fixed_deposits`, `savings_sweeps`, `custom_categories`, `documents`, `user_preferences`, `sms_sender_rules`, `sms_sync_logs`, `reconciliation_links`, `listening_schedules`, `ai_analyses`, `audit_logs`.
3. **Security & RLS**:
   - Row-Level Security enabled on every table.
   - Policies explicitly target role `authenticated` with `(select auth.uid()) = user_id` in both `USING` and `WITH CHECK` clauses (avoiding per-row `auth.uid()` re-evaluation).
   - No `service_role` keys or raw credentials stored in client code.
4. **Hardened RPC Function (`supabase/sync-server.sql`)**:
   - Fixed `upsert_versioned_transaction` parameter `p_id` to `uuid` and set explicit `search_path = public, pg_temp`.
5. **Indexes**:
   - Added B-tree indexes across all `user_id` foreign keys plus partial unique/lookup index `(user_id, external_id)` and descending date index `(user_id, transaction_date desc)`.

## Deploying to Hosted Supabase Project
1. Link your FinanceOS project (`amrdtpeawuyrkvgorvfo`): `supabase link --project-ref amrdtpeawuyrkvgorvfo`
2. Apply migrations cleanly: `supabase db push`
3. Set Gemini secret on backend only: `supabase secrets set GEMINI_API_KEY="your-key"`
4. Deploy Edge Functions: `supabase functions deploy gemini-copilot` and `supabase functions deploy delete-account`
