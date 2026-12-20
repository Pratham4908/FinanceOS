# FINANCEOS 2.0 SECURITY AUDIT

**Project**: FinanceOS 2.0 (`com.personal.financeos`)  
**Scope**: Client Storage, Android Permissions, Speech/SMS Capture, Supabase RLS & Edge Functions, Google Gemini Proxy, Auth & Lock Controls

---

## 1. Secret Management & Key Isolation
- **Gemini API Key**: Stored strictly server-side (`Deno.env.get("GEMINI_API_KEY")`) inside `supabase/functions/gemini-copilot/index.ts`. Zero Gemini API keys exist in `app/`, `components/`, `lib/`, `constants/`, `.env`, or `android/`.
- **Supabase Service Role Key**: Restricted exclusively to Edge Functions (`supabase/functions/delete-account/index.ts`). Verified via automated test (`tests/security-phase14.test.ts`).
- **Signing Credentials**: Loaded strictly from git-ignored `.env.signing.local` via `scripts/build-signed-apk.ps1` and never checked into VCS.

## 2. Authentication, App Lock & PIN Security
- **Biometric & Device Screen Lock**: Managed via `expo-local-authentication` with lifecycle relocking on background transition (`app/_layout.tsx`).
- **Fallback App PIN (`lib/pinLock.ts`)**: Stored as a 16-byte randomly salted, 1024-iteration SHA-256 hash inside Android `SecureStore` + encrypted fallback envelope; plaintext PINs are never persisted.
- **Brute-Force Protection**: 5 consecutive wrong PIN attempts enforce a 30-second lockout checked with constant-time hash comparison.

## 3. Data Encryption & Local Storage Hardening
- **Authenticated Local Envelopes (`enc:v1:`)**: `lib/secureLedgerStorage.ts` protects primary ledgers, custom categories, SMS sender rules, SMS diagnostics logs, listening schedules, reconciliation audit logs, alert preferences, AND offline sync queues (`lib/syncQueue.ts`) with a 256-bit hardware-backed `SecureStore` master key (`pendingMasterKeyPromise` prevents first-run race conditions).
- **Android Native Queue (`FinanceNotificationListenerService.kt`)**: Captured notification & SMS payloads are encrypted via Android Keystore (`AES/GCM/NoPadding`, random IV per write) inside `MODE_PRIVATE` SharedPreferences.

## 4. Android Permissions & Play Policy Compliance
- `RECEIVE_SMS` (not `READ_SMS`): Only intercepts new incoming bank SMS broadcasts; never sweeps historical personal SMS inbox messages.
- `RECORD_AUDIO` + `FOREGROUND_SERVICE_MICROPHONE`: Explicitly user-initiated, visible persistent notification with `Pause` / `Resume` / `Stop` actions (`FinanceVoiceForegroundService.kt`), zero raw audio byte buffers retained, and Android 14–16 background FGS restriction respected via notification prompt fallback (`FinanceVoiceScheduleReceiver.kt`).
- `allowBackup="false"` enforced in `AndroidManifest.xml`.

## 5. Supabase Schema & RLS Audit
- Every table in `20261018110114_financeos_init.sql` and `20261207000001_financeos_v2_upgrade.sql` enforces `ENABLE ROW LEVEL SECURITY` with `(select auth.uid()) = user_id` scoped to role `authenticated` (`USING` + `WITH CHECK`).
- Hardened `upsert_versioned_transaction` (`supabase/sync-server.sql`) uses `SECURITY INVOKER` + `set search_path = public, pg_temp` + typed `uuid` ID.
- All Gemini requests execute through `supabase/functions/gemini-copilot/index.ts` after verifying JWT, enforcing a 25 req / 5 min per-user rate limit, capping body payload to 24 KB, and stripping bank account numbers, phone numbers, and raw SMS texts (`buildMinimizedFinancialContext`).

## 6. User Rights & Data Erasure
- Export CSV/JSON available via Data & Backups (`app/data.tsx`).
- Two-step typed confirmation account deletion (`DELETE`) invokes `delete-account` Edge Function to erase the Supabase auth user & cascade tables, followed by complete local key & AsyncStorage erasure (`deleteAccountAndWipeLocalData()`).
