# Finance OS Supabase schema contract

The client sync layer expects these user-owned tables:

| Table | Required identity | Core fields |
|---|---|---|
| accounts | id, user_id | name, institution, type, balance, currency |
| transactions | id, user_id | account_id, amount, type, category, transaction_date |
| assets | id, user_id | name, value, category |
| liabilities | id, user_id | name, balance, category |
| goals | id, user_id | name, target, current |
| budgets | id, user_id | category, monthly_limit |
| holdings | id, user_id | symbol, quantity, average_cost |
| recurring_rules | id, user_id | next_run, amount, frequency |

Sync metadata:
- client_version bigint
- updated_at timestamptz
- external_id should be unique within provider/connection scope for imported transactions.

Security:
- RLS enabled on every user-owned table.
- Policies must constrain reads/writes to auth.uid().
- No provider password/PIN/OTP/CVV/token secrets in these client-readable tables.

Before production, compare this contract against the actual Supabase database and update mappings rather than guessing column names.
