# Phase 15 — Offline-first sync queue

Implemented:
- Persistent sync operation queue
- Network awareness through NetInfo
- Retryable upsert/delete queue operations
- Attempt/error tracking
- Sync queue UI
- Version-aware conflict-resolution utility
- Client-version SQL columns and indexes
- Queue-aware Cloud Sync flow
- Background-safe local automation remains separate from network sync
- Sync tests

Important:
- The current generic sync service still needs final schema-specific mapping and a full multi-device conflict policy before production.
- Do not sync provider access tokens through this queue.
- Financial provider credentials remain server-side only.
- Background network sync is best-effort because mobile operating systems control background execution.

Next:
- Schema migration verification against actual Supabase database
- Server-side version conflict enforcement
- Realtime updates (if desired)
- Full device-to-device conflict tests
- Build/test cleanup in a real Node/Expo environment
- Final production release candidate
