# FinanceOS 2.0 — Target Architecture

## 1. Architectural Principles

1. **Preserve & Extend:** Keep all working Zustand store actions, encrypted local ledger (`enc:v1:`), Expo Router routes, and Supabase RLS isolation intact while fixing bugs and modularizing new capabilities into clean domain libraries under `lib/`.
2. **Local-First & Zero Silent Data Loss:** Every accepted transaction (manual, voice, SMS/notification, recurring, sweep) writes atomically to local encrypted storage first, updates derived/consistent balances, and enqueues failed cloud operations into an encrypted, idempotent retry queue.
3. **Security by Default:** Gemini API credentials, service-role keys, and rate-limit state live exclusively in Supabase Edge Functions. Raw audio is never uploaded or persisted by default; SMS raw bodies stay local and encrypted, and sensitive tokens/OTPs are scrubbed before any AI call.
4. **Native Android 16 Fidelity:** Hardware Back & Predictive Back use AndroidX `OnBackPressedDispatcher` + `OnBackPressedCallback` synchronized with JS navigation & modal state; background voice capture uses a compliant Android `FOREGROUND_SERVICE_MICROPHONE` service with persistent notification controls.

---

## 2. Layered System Architecture

```
+-----------------------------------------------------------------------+
|                       UI & Presentation Layer (app/, components/)     |
|  - Root Stack & Tabs (Android 16 predictive-back safe)                |
|  - Premium Fintech Design System (constants/theme.ts + components/ui) |
|  - Voice Overlay / Waveform Sheet, Copilot Chat, SMS Review & Rules   |
|  - Dashboard, Activity, Budgets, Goals, Investments/SIP, Reports      |
+-----------------------------------+-----------------------------------+
                                    |
+-----------------------------------v-----------------------------------+
|                     Domain & Engine Layer (lib/)                      |
|  - Store & Ledger: store.ts, finance.ts, secureLedgerStorage.ts       |
|  - SMS Engine: smsTracker.ts, smsAutoSync.ts, smsSenderRules.ts       |
|  - Voice Engine: voiceEngine.ts, voiceParser.ts, voiceCommands.ts     |
|  - Reconciliation: voiceSmsReconciler.ts, reconcile.ts                |
|  - AI Intelligence: geminiService.ts, copilotEngine.ts, insights.ts   |
|  - Sync & Offline: cloud.ts, sync.ts, syncEngine.ts, syncQueue.ts     |
|  - Security: appLock.ts (Biometric + PIN), session.ts, privacy.ts     |
+-----------------------------------+-----------------------------------+
                                    |
          +-------------------------+-------------------------+
          |                                                   |
+---------v-----------------------+         +-----------------v---------+
|  Native Android Layer (Kotlin)  |         |  Supabase Backend         |
|  - MainActivity (BackDispatcher)|         |  - Postgres + Strict RLS  |
|  - FinanceSmsReceiver           |         |  - Migrations (001, 002)  |
|  - FinanceNotificationListener  |         |  - Edge Functions:        |
|  - FinanceVoiceModule           |         |    * gemini-copilot       |
|  - FinanceVoiceForegroundService|         |    * delete-account       |
|  - FinanceVoiceScheduleReceiver |         |    * financial-provider   |
+---------------------------------+         +---------------------------+
```

---

## 3. Subsystem Designs

### 3.1 Android 16 Back Navigation & Predictive Back
- **Native (`MainActivity.kt`):**
  - Register a dedicated `OnBackPressedCallback(true)` on `onBackPressedDispatcher` in `MainActivity.onCreate`.
  - Route every physical Back button press and Android 16 predictive back gesture through `ReactActivityDelegate.onBackPressed()` so JS `BackHandler` always fires first.
  - When JS `BackHandler` indicates no JS handler consumed Back (`invokeDefaultOnBackPressed()`), temporarily disable the callback (or safely `moveTaskToBack(true)` / delegate cleanly when at the root screen) so the app moves to background instead of prematurely killing the activity when deeper screens remain, and never enters an infinite loop.
  - Add `android:enableOnBackInvokedCallback="true"` (with proper `OnBackPressedCallback` support) and verify `compileSdk` / `targetSdk` compatibility with installed Android SDKs (`android-35` / `android-36+` edge-to-edge safe insets).
- **JavaScript (`lib/navigationBack.ts`, `app/_layout.tsx`, screen headers):**
  - Single centralized root fallback `BackHandler` integration coordinated with Expo Router (`router.canGoBack()`), active modals/overlays (`useBackOverride`), and `selectionMode` in Activity.
  - Consistent header back button across all non-tab/More-wrapped destinations (`accounts`, `more-assets`, `more-analytics`, `alerts`, `settings`, etc.).

### 3.2 SMS Auto-Sync Engine v2
- **Pipeline:** `Incoming SMS / Notification` -> `Sender Verification (DLT IDs + Trusted Patterns + User Rules)` -> `Pre-Filter (OTP / Promo / Balance-Only rejection)` -> `Classification (debit, credit, upi, card, atm, transfer, refund, reversal, failed, pending, balance_only, otp, promo)` -> `Structured Extraction (amount, currency, type, merchant, VPA, account tail, UTR/RRN/ref, date, time, available balance)` -> `Validation & Account Resolution` -> `Multi-Signal Deduplication (UTR/RRN + cross-source fingerprint)` -> `Auto-Import or Review Queue` -> `Sync History & Diagnostics`.
- **Reversal & Self-Transfer Protection:** Reversals and refunds are tagged separately (`refund` / `reversal` metadata) and never treated as salary/new income; detected self-transfers between two owned accounts prompt/convert to `transfer` instead of double-counting expense + income.

### 3.3 Multilingual Voice Transaction Engine + Background Foreground Service
- **Languages:** `English` (`en-IN`), `Hindi` (`hi-IN`), `Hinglish` (mixed Latin Hindi+English), `Marathi` (`mr-IN` / transliterated Marathi).
- **Mode A (Tap-to-Talk) & Mode B (Continuous Open-App Listening):**
  - Native `FinanceVoiceModule.kt` wraps `android.speech.SpeechRecognizer` (preferring `createOnDeviceSpeechRecognizer` on Android 13+ when offline/available, falling back to `createSpeechRecognizer`), emitting `onPartialResult`, `onResult`, `onRmsChanged`, `onError`, and `onStateChange`.
- **Extraction & Validation (`lib/voiceParser.ts` + optional Gemini structured assist):**
  - Splits multi-item utterances (`"40 rupees chai and 20 rupees biscuits"` -> 2 items).
  - Extracts amount, type, description, merchant/recipient, category, subcategory, payment method, account hint, date/time (`aaj`, `kal`, `today`, `yesterday`), currency, confidence score.
  - Detects missing critical info (`"I spent 250"` -> clarification prompt; `"I gave Rahul 500"` -> asks lending/gift/repayment/expense).
  - Supports natural voice edit/undo commands (`"Change my last transaction to ₹80"`, `"I paid through cash, not UPI"`, `"Delete the last transaction"`, `"Undo the last voice transaction"`, `"Show today's expenses"`).
- **Mode C (Background Voice Foreground Service — `FinanceVoiceForegroundService.kt`):**
  - Declared with `foregroundServiceType="microphone"` and permissions `RECORD_AUDIO`, `FOREGROUND_SERVICE`, `FOREGROUND_SERVICE_MICROPHONE`, `POST_NOTIFICATIONS`.
  - Explicit user opt-in only; persistent ongoing notification showing active/paused state with **Pause / Resume / Stop** action buttons; zero raw audio file storage or audio upload.
  - **Manual & Scheduled Activation:** Configurable time windows & weekdays (`08:00–13:00`, etc.) managed via `FinanceVoiceScheduleReceiver.kt` (`AlarmManager`). Respects Android 14+/15/16 restrictions: if the OS blocks starting a `microphone` FGS from the background while the app is not in an eligible state, logs the restriction and posts a notification inviting one-tap user activation instead of failing silently.

### 3.4 Secure Google Gemini Integration
- **Edge Function (`supabase/functions/gemini-copilot/index.ts`):**
  - Verifies Supabase Auth JWT (`auth.getUser()`).
  - Reads `GEMINI_API_KEY` from backend secrets (`Deno.env.get("GEMINI_API_KEY")`).
  - Supports structured JSON modes: `copilot_qa`, `voice_extract`, `nl_search`, `anomaly_insights`, `budget_recommendations`, `financial_report`.
  - Per-user sliding-window rate limit + payload minimization (aggregated financial snapshot & sanitized ledger slice; never sends raw SMS, passwords, OTPs, or account numbers).
- **Client Gateway (`lib/geminiService.ts`):**
  - Invokes `gemini-copilot` with strict schema validation and timeout; seamlessly falls back to enhanced on-device `copilotEngine.ts` and `voiceParser.ts` when offline or unconfigured, always disclosing whether live Gemini or on-device analysis answered.

### 3.5 Voice + SMS Reconciliation (`lib/voiceSmsReconciler.ts`)
- Matches `voice` entries against `sync` (SMS/notification) entries within configurable time windows (default ±2 hours, expandable to ±24h), exact/close amount tolerance, payment method, account, and merchant/category similarity.
- Categorizes candidates into `matched` (auto-link suggestion), `potential_duplicate`, or `unmatched_sms`, maintaining an immutable reconciliation audit log and preventing duplicate expenses.

### 3.6 Supabase Schema & Offline Sync Hardening
- **New Migration (`supabase/migrations/20261207000001_financeos_v2_upgrade.sql`):**
  - Adds missing columns (`accounts.archived`, `accounts.account_number_tail`, `accounts.opening_balance`, `budgets.unused_action`, `transactions.subcategory` alignment, `transactions.currency`, `transactions.status`, `transactions.confidence`, `transactions.reconciled_with_id`, `transactions.raw_source_hash`, `transactions.voice_transcript`).
  - Adds normalized tables: `categories`, `fixed_deposits`, `documents`, `savings_sweeps`, `user_preferences`, `sms_sender_rules`, `sms_sync_logs`, `reconciliation_links`, `listening_schedules`, `ai_analyses`, `audit_logs`.
  - Enables strict RLS on every table using `(select auth.uid()) = user_id` and `TO authenticated` with both `USING` and `WITH CHECK`.
  - Adds proper indexes on `(user_id, ...)` and fixes `upsert_versioned_transaction` UUID type alignment.
- **Sync Engine Fix:**
  - Normalizes entity keys (`transactions`, `accounts`, etc.) consistently across `store.ts`, `syncQueue.ts`, `syncEngine.ts`, and `cloud.ts`.
  - Encrypts `syncQueue` via `writeSecureLedger` / `readSecureLedger`.
  - Enqueues offline retries for all CRUD mutations (`add`, `update`, `delete`) across all entities.
