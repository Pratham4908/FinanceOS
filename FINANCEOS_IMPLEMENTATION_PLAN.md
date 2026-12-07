# FinanceOS 2.0 — Master Implementation Plan

This plan follows the 15-phase implementation sequence strictly, with automated verification between every phase.

---

## Phase Execution Roadmap

### Phase 1: Complete Project Audit (Completed)
- Inspected codebase, `package.json`, Android native layer, Expo Router navigation, SMS sync, Zustand store, Supabase migrations/functions, and security posture.
- Baseline verified: `release:audit` PASS, `typecheck` PASS, `lint` PASS, `manifest:check` PASS, Jest `44 suites / 207 tests` PASS.
- Deliverables written: `FINANCEOS_AUDIT.md`, `FINANCEOS_BUGS.md`, `FINANCEOS_ARCHITECTURE.md`, `FINANCEOS_IMPLEMENTATION_PLAN.md`.

### Phase 2: Android 16 Navigation & Stability
- Update `MainActivity.kt` to register an `OnBackPressedCallback` with `onBackPressedDispatcher`, properly dispatching hardware Back and predictive back gestures to React Native (`ReactActivityDelegate.onBackPressed()`), and moving to background cleanly at root without finishing prematurely.
- Update `AndroidManifest.xml` for Android 16 predictive back compatibility and clean edge-to-edge/safe-area behavior (`styles.xml` + `SafeAreaProvider`).
- Add consistent UI header back buttons on wrapped More screens (`app/(tabs)/accounts.tsx`, `app/(tabs)/assets.tsx`, `app/(tabs)/analytics.tsx`) and modal/selection BackHandler hooks (`app/(tabs)/transactions.tsx`, `app/(tabs)/home.tsx`).
- Add unit tests for navigation fallback logic & verify Android manifest/gradle compilation.

### Phase 3: Complete SMS Auto-Sync Engine
- Upgrade `FinanceSmsReceiver.kt` and `FinanceNotificationListenerService.kt`:
  - Add trusted Indian bank DLT sender verification & configurable sender patterns.
  - Reject OTPs, promo messages, and **balance-only** SMS cleanly before queue entry.
  - Normalize dedupe fingerprints using message hash without timestamp skew across SIM/notification overlap.
- Upgrade `lib/smsTracker.ts`, `lib/smsAutoSync.ts`, and create `lib/smsSenderRules.ts`:
  - Full classification (`debit`, `credit`, `upi`, `card`, `atm`, `bank_transfer`, `refund`, `reversal`, `failed`, `pending`, `balance_only`, `otp`, `promotional`).
  - Extract amount, currency, merchant/VPA, sender, account suffix, UPI ref/UTR/RRN, date, time, and available balance.
  - Prevent reversals/failed/pending/self-transfers from silently inflating income or duplicating entries.
  - Track sync history, failed/rejected message diagnostics, last successful sync, and user-configurable sender rules in `app/sms-tracker.tsx`.
- Add comprehensive SMS unit & integration tests (`tests/sms-auto-sync.test.ts` + new suites).

### Phase 4–7: Multilingual Voice Transaction Engine (Tap-to-Talk & Continuous)
- **Phase 4 (Architecture):** Define typed schemas (`lib/voiceTypes.ts`), category taxonomy (`lib/categories.ts` covering all 19+ categories + custom categories), and platform speech adapter (`lib/voiceCapture.ts`).
- **Phase 5 (Speech Recognition):** Build native Kotlin `FinanceVoiceModule.kt` using `android.speech.SpeechRecognizer` (on-device where supported + network fallback, RMS dB events, `en-IN` / `hi-IN` / `mr-IN` switching) + Web fallback.
- **Phase 6 (Multilingual Extraction & Category Intelligence):** Build `lib/voiceParser.ts` handling English, Hindi, Hinglish, Marathi, natural time words (`aaj`, `kal`), multi-expense sentence splitting (`"40 rupees chai and 20 rupees biscuits"` -> 2 transactions), and all required categories.
- **Phase 7 (Validation, Clarification, Voice Commands & UI):**
  - Clarification engine (`"I spent 250"` -> asks what for; `"I gave Rahul 500"` -> asks lending/gift/repayment/expense).
  - Voice edit/undo command engine (`lib/voiceCommands.ts`) with confirmation before destructive delete/undo.
  - Polished `components/VoiceTransactionModal.tsx` & `app/voice.tsx` with animated waveform, live transcript, editable extracted cards, category & account selectors, and undo banner.

### Phase 8–9: Android Background Voice Foreground Service & Schedules
- **Phase 8 (Foreground Service):**
  - Implement `FinanceVoiceForegroundService.kt` (`foregroundServiceType="microphone"`), persistent notification with Pause / Resume / Stop actions, `POST_NOTIFICATIONS` + `RECORD_AUDIO` + `FOREGROUND_SERVICE_MICROPHONE` permission handling, battery optimization guidance, and zero raw audio retention.
- **Phase 9 (Manual & Scheduled Activation):**
  - Implement `lib/voiceSchedule.ts` + `FinanceVoiceScheduleReceiver.kt` (`AlarmManager` windows, day-of-week selection, schedule history, explicit Android 14+/15/16 background microphone restriction disclosure & one-tap notification prompt fallback).
  - Add dedicated Background Voice Controls & Schedule Manager screen (`app/voice-background.tsx`) linked from Voice & Settings.

### Phase 10: Secure Google Gemini Integration
- Create `supabase/functions/gemini-copilot/index.ts` (JWT auth, `GEMINI_API_KEY` server secret, rate limiting, structured JSON outputs via Gemini `generateContent`, strict data minimization).
- Create `lib/geminiService.ts` and upgrade `lib/copilotEngine.ts`, `lib/insights.ts`, `lib/reports.ts`, and `app/copilot.tsx`:
  - Real-time Q&A over authorized FinanceOS data (with verified deterministic fallback when offline or secret not configured).
  - Anomaly detection, budget optimization, recurring pattern detection, NL transaction search, financial summaries, and informational-only investment disclaimers.

### Phase 11: Voice + SMS Reconciliation Engine
- Create `lib/voiceSmsReconciler.ts` and `app/reconciliation.tsx`:
  - Matches `voice` and `sync` transactions by amount, configurable time window, merchant, account, payment reference, and transaction type.
  - Supports `matched`, `potential_duplicate`, `unmatched_sms`, manual merge, manual keep-both, dismiss, and audit log trail.
  - Integrates automatically into `smsAutoSync.ts` & voice save workflow so duplicates are flagged for review instead of silently double-counted.

### Phase 12: Supabase Schema, RLS & Offline Sync Hardening
- Author `supabase/migrations/20261207000001_financeos_v2_upgrade.sql` covering all missing tables, columns, indexes, and optimized `(select auth.uid())` RLS policies.
- Fix critical bugs in `lib/cloud.ts`, `lib/syncEngine.ts`, `lib/syncQueue.ts` (encrypted queue + correct entity naming + snake_case mapping), `lib/realtime.ts` (persist updates), and `lib/store.ts` (enqueue all offline mutations + atomic balance integrity + audit logs).

### Phase 13: Complete UI/UX Redesign & Module Upgrades
- Upgrade `constants/theme.ts` and shared UI components (`components/ui/`) for a cohesive, calm, mature fintech visual language across Dark Obsidian and Light Titanium themes (fixing light-mode contrast defects).
- Upgrade Dashboard (`app/(tabs)/home.tsx`), Activity (`app/(tabs)/transactions.tsx`), Budgets (`app/budgets.tsx`), Goals (`app/goals.tsx`), Investments & SIPs (`app/investments.tsx`), Reports (`app/reports.tsx` — daily/weekly/monthly/annual/category/savings/investment + export), Alerts (`app/alerts.tsx` + configurable rules), and Settings (`app/settings.tsx` — PIN/Biometric lock, data export, account deletion via `delete-account`, privacy policy & permissions hub).

### Phase 14: Security Audit & Complete Testing
- Implement `lib/pinLock.ts` (hashed salted PIN stored in `SecureStore` alongside biometric lock in `appLock.ts`) and account deletion flow.
- Expand Jest test suite across Android back helpers, SMS parsing/dedupe, multilingual voice extraction/splitting/commands, voice+SMS reconciliation, Gemini client schema validation/fallback, offline sync queue, and security/RLS invariants.
- Produce `FINANCEOS_SECURITY_AUDIT.md`, `FINANCEOS_TEST_REPORT.md`, and `supabase/MIGRATION_DOCS.md`.

### Phase 15: Production Android Release Build & Verification
- Align `android/gradle.properties` and `scripts/build-signed-apk.ps1`, run full `npm run release:gate` (`release:audit`, `manifest:check`, `typecheck`, `test`, `lint`, `doctor`), assemble & sign `FinanceOS-release.apk` (with v2/v3 signature verification), check ADB install if device connected, and finalize `README.md` + `FINANCEOS_FINAL_REPORT.md` (including known limitations & future improvements).
