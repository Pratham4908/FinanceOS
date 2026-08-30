# Finance OS security review — RC1

## Client
- Public Supabase URL/anon key are acceptable client configuration.
- Provider secrets must never be bundled.
- Financial payloads must not be logged.
- Biometric authentication is a local device gate, not a replacement for server authentication.

## Supabase
- Every user-owned table must have RLS enabled.
- Every policy must use the authenticated user's ID.
- Realtime publication must contain only approved tables.
- Provider connection secrets must not be client-readable.

## Sync
- External transaction IDs should be unique per provider/connection.
- Server-side version enforcement must be tested before enabling.
- Offline queue data may contain sensitive information and must remain device-private.

## Release
- Test with two independent accounts.
- Test revoked sessions.
- Test password reset.
- Test stale writes.
- Test offline/online transitions.
- Test export privacy.
