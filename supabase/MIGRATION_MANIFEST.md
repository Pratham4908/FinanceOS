# Finance OS production migration order

Apply and verify in this order:

1. Base schema + user ownership
2. RLS policies
3. Financial connection metadata
4. Sync indexes
5. `sync-versioning.sql`
6. `sync-server.sql`
7. `conflict-enforcement.sql` only after testing existing update policies
8. Enable Realtime only for approved user-owned tables

Never put provider access/refresh tokens in client-readable tables.

Before production:
- Run each migration in a staging project first.
- Test a normal user against another user's rows.
- Test sign-out/sign-in with two accounts.
- Test stale-version writes.
- Test duplicate external transaction ingestion.
