# Phase 16 — Production sync + realtime foundation

Implemented:
- Persistent external-transaction idempotency memory
- Realtime Supabase channel foundation
- Account/transaction live update screen
- Server-side versioned transaction upsert function
- Provider-sync isolation contract
- Explicit forbidden client-secret list
- Realtime navigation
- Provider boundary tests

Important:
- Realtime requires enabling the desired tables in Supabase Realtime and validating RLS behavior.
- The server-side version function is a template and must be tested against the exact production schema before use.
- Provider credentials/tokens remain server-side and are never part of mobile sync or realtime payloads.
- Final provider integration still requires choosing an approved consent-based provider.

Next:
- Validate/migrate actual production Supabase schema
- Full multi-device integration tests
- Final transaction/account data mapping
- Provider adapter implementation
- Android/iOS build and device QA
- Release candidate hardening
