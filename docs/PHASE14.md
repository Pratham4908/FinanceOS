# Phase 14 — Real cloud-sync integration layer

Implemented:
- Persistent Supabase client with AsyncStorage auth sessions
- Auth state foundation
- Cloud pull service
- Cloud merge + push sync flow
- Dedicated Cloud Sync screen
- Sync availability/status messaging
- Background task now invokes local Finance OS automation safely
- RLS/index audit for sync-accessed tables
- More navigation updated

Sync behavior:
- Records are merged by stable IDs.
- On same-ID conflicts, the current local record wins in this client implementation.
- After merge, the resulting snapshot is pushed to the authenticated user's cloud rows.
- Provider-specific bank/UPI synchronization is intentionally separate from generic cloud backup.

Production caveat:
- The exact database column mapping must be checked against the final Supabase schema before shipping.
- Conflict resolution should be upgraded to timestamp/version-based reconciliation for multi-device editing.
- Background execution frequency is controlled by iOS/Android and is not guaranteed to run every 15 minutes.
