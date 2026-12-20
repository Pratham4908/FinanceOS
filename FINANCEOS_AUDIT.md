# FinanceOS 2.0 — Complete Project Audit

**Audit Date:** 2026-12-07  
**Workspace:** `c:\FinanceOS final\FinanceOS`  
**App Identifier:** `com.personal.financeos` (version `0.1.0`, `versionCode 2034`)  
**Target Upgrade:** FinanceOS 2.0  

---

## 1. Executive Summary

FinanceOS is an existing **Expo SDK 53 / React Native 0.79.6 / TypeScript** personal finance application targeting Android (primary) and Web, backed by **Supabase (PostgreSQL + RLS + Edge Functions)** and encrypted local persistence (`enc:v1:` SHA-256 CTR + HMAC-SHA256 stored in `AsyncStorage` with keys in `expo-secure-store`).

### Baseline Verification Results (Observed 2026-12-07)
| Check | Command | Outcome | Notes |
|---|---|---|---|
| Release audit | `npm run release:audit` | **PASS** | 0 secret leak findings, 0 missing required docs/files |
| Manifest check | `npm run manifest:check` | **PASS** | Required packages present (`npm`) |
| TypeScript | `npm run typecheck` | **PASS** | `tsc --noEmit` exited 0 (`strict: true`, excludes `supabase/functions`) |
| ESLint | `npm run lint` | **PASS** | `eslint .` exited 0 |
| Automated tests | `npm test -- --runInBand` | **PASS** | **44 suites / 207 tests passed**, 0 failed |
| Dependency check | `npm run dependency:check` | **PASS** | `packageLock: true`, `nodeModules: true`, `expo: true`, `jest: true` |
| Provider config | `npm run provider:check` | **FAIL (expected)** | Provider OAuth env vars not configured; `publicSecretLeakNames: []` |
| Connected ADB devices | `adb devices -l` | **NONE** | No physical Android device or emulator currently connected |
| Runtime secrets present | Env probe | **NO** | `GEMINI_API_KEY`, `GOOGLE_API_KEY`, `SUPABASE_ACCESS_TOKEN` are unset locally; Supabase URL (`amrdtpeawuyrkvgorvfo.supabase.co`) & anon key are configured in `.env` / `.env.production` |

---

## 2. Technology Stack & Dependency Inventory

### Core Runtime (`package.json`)
- **Framework:** `expo` `53.0.27`, `expo-router` `~5.1.4` (`5.1.11` installed), `react` `19.0.0`, `react-native` `0.79.6`
- **Navigation:** `@react-navigation/native` `^7.1.6`, `@react-navigation/native-stack` `^7.3.10`, `@react-navigation/bottom-tabs` `^7.3.10`, `react-native-screens` `~4.11.1`, `react-native-safe-area-context` `5.4.0`
- **State & Storage:** `zustand` `^5.0.8`, `@react-native-async-storage/async-storage` `2.1.2`, `expo-secure-store` `~14.2.3`, `expo-crypto` `~14.1.5`
- **Backend & Connectivity:** `@supabase/supabase-js` `^2.55.0`, `@react-native-community/netinfo` `11.4.1`, `ws` `^8.21.3`
- **Native Device Capabilities:** `expo-local-authentication` `~16.0.5`, `expo-background-task` `~0.2.8`, `expo-task-manager` `~13.1.6`, `expo-clipboard` `~7.1.5`, `expo-document-picker` `~13.1.6`, `expo-file-system` `~18.1.11`, `expo-sharing` `~13.1.5`, `expo-intent-launcher` `~12.1.5`, `expo-haptics` `~14.1.4`
- **Tooling:** TypeScript `~5.8.3` (`strict: true`), Jest `~29.7.0`, `jest-expo` `~53.0.14`, ESLint `^9.22.0`
- **Overrides:** `image-size: 2.1.0` (with `scripts/patch-metro-image-size.mjs`), `postcss: 8.5.23`

### Dependency Gaps & Risks
1. **No Speech/Voice or Audio Foreground Service package installed:** Voice recognition, RMS waveform metering, foreground microphone service, and scheduled background listening must be built cleanly via native Android Kotlin modules (`android.speech.SpeechRecognizer` + `Service` with `FOREGROUND_SERVICE_MICROPHONE`) and Web fallback, avoiding bloated/unmaintained third-party wrappers.
2. **No `@google/genai` or AI SDK on backend yet:** Must be invoked server-side from a Supabase Edge Function using standard HTTPS `fetch` to Google Gemini REST API (`generativelanguage.googleapis.com`) so Deno Edge Functions stay lightweight and dependency-free.
3. **Production dependency advisories:** `AUDIT_REPORT.md` notes 16 moderate advisories (`npm audit` hangs in offline/restricted environments); remediating transitive Expo/Metro packages requires a coordinated Expo SDK upgrade (deferred to preserve SDK 53 stability).
4. **Unused/legacy package artifacts:** Root directory contains stray `h -u origin financeos-local-version` (`50,616` bytes) and `tools/Assets.js.instrument-backup`.

---

## 3. Application Architecture Audit

### Route Inventory (`app/`)
- **Root layout (`app/_layout.tsx`):** Handles font loading (`1500ms` timeout fallback), hidden-route enforcement (`lib/pageVisibility.ts`), biometric App Lock (`expo-local-authentication`), Supabase auth check (`8000ms` timeout) & `onAuthStateChange`, 30s foreground interval for `runAutomations()` & `processCapturedFinanceMessages()`, `registerFinanceBackgroundTask()`, `subscribeToFinanceChanges()`, root `<Stack screenOptions={{ headerShown: false, animation: "fade" }} />`, and `OnboardingModal`.
- **Tab navigator (`app/(tabs)/_layout.tsx`):** 4 visible tabs (`home`, `transactions`, `budgets`, `goals`) + center `ai` tab overridden by `RadialSpeedDial` Quick Action trigger + 4 hidden tab routes (`assets`, `analytics`, `accounts`, `more` with `href: null`).
- **Root Stack screens:** `accounts`, `alerts`, `budgets`, `calendar`, `copilot`, `data`, `documents`, `error`, `finance-more`, `fixed-deposits`, `goals`, `insights`, `investment-ledger`, `investments`, `liabilities`, `more-analytics`, `more-assets`, `networth`, `recurring`, `reports`, `savings`, `settings`, `sms-tracker`, `upcoming-payments`, `+not-found`, and `auth/*` (`index`, `login`, `signup`, `forgot-password`, `reset-password`).

### State Management (`lib/store.ts`)
- Single monolithic Zustand store (`2,332` lines) managing `accounts`, `archivedAccounts`, `transactions`, `assets`, `liabilities`, `goals`, `budgets`, `snapshots`, `holdings`, `recurring`, `investmentTransactions`, `documents`, `alerts`, `fixedDeposits`, `savingsSweeps`, theme, privacy mask, onboarding, and sync state.
- **Strengths:** Local-first encrypted persistence (`writeSecureLedger`), deterministic recurring catch-up (`executeDueRecurring`), budget rollover/savings sweep accounting, account balance mutation via `applyTransactionToAccounts`, reverse-then-reapply on transaction edit/delete.
- **Weaknesses:**
  - `store.ts` only enqueues `addTransaction` failures into `syncQueue` (and uses `"transaction"` singular, which fails in `syncEngine.ts`!); edits, deletes, accounts, goals, budgets, assets, liabilities, holdings, and recurring mutations silently drop cloud failures with `.catch(() => {})`.
  - No state slices or persistence for `categories`, `voice` drafts/pending clarifications, `smsSyncHistory` / `smsSenderRules`, `reconciliationLinks`, `aiInsights` / `copilotHistory`, `listeningSchedules`, or `notificationSettings`.

### Theme & Design System (`constants/theme.ts`)
- Dual palette (`darkColors` Obsidian & `lightColors` Ceramic Titanium) with `useSyncExternalStore` reactivity (`useTheme()`), plus `ambientTheme.ts` and `appIcons.ts`.
- Inconsistent adoption across screens: several screens hardcode `"rgba(255, 255, 255, 0.05)"` or `"#FFFFFF"` on backgrounds/borders/text (invisible or low contrast on Light theme).

---

## 4. Android Native & Android 16 Audit

### Current Configuration
- `android/app/build.gradle`: `namespace 'com.personal.financeos'`, `applicationId 'com.personal.financeos'`, `versionCode 2034`, `minSdkVersion`, `compileSdkVersion`, `targetSdkVersion` inherited from `ExpoRootProjectPlugin.kt` (defaults: `minSdk 24`, `compileSdk 35`, `targetSdk 35`, `buildTools 35.0.0`).
- Local Android SDK (`C:\Users\VICTUS\AppData\Local\Android\Sdk`): platforms `android-35`, `android-37.0`; build-tools `35.0.0`, `36.0.0`.
- `android/gradle.properties`: `newArchEnabled=true`, `hermesEnabled=true`, `expo.edgeToEdgeEnabled=false`, `reactNativeArchitectures=armeabi-v7a,arm64-v8a,x86,x86_64`.
- `scripts/build-signed-apk.ps1`: builds with `-PnewArchEnabled=false`, conflicting with `gradle.properties` (`newArchEnabled=true`).
- `android/app/src/main/res/values/styles.xml`: sets `<item name="android:windowOptOutEdgeToEdgeEnforcement" tools:targetApi="35">true</item>` which Android 16 ignores.

### Existing Native Modules & Services
- `MainActivity.kt`: extends `ReactActivity()`, passes `null` to `super.onCreate(null)` (correct for `react-native-screens`), overrides `invokeDefaultOnBackPressed()` with `moveTaskToBack(false)` only for `SDK_INT <= R` and `super.invokeDefaultOnBackPressed()` for `S+`.
- `FinanceSmsReceiver.kt`: listens to `android.provider.Telephony.SMS_RECEIVED` (requires runtime `RECEIVE_SMS`; does **not** declare `READ_SMS`), filters via `FinanceNotificationListenerService.looksLikeTransaction(sender, text)`, persists encrypted queue.
- `FinanceNotificationListenerService.kt`: listens to `NotificationListenerService`, extracts `EXTRA_BIG_TEXT` / `EXTRA_TEXT` / `EXTRA_TEXT_LINES`, encrypts captured items using AndroidKeyStore AES/GCM (`FinanceOS.NotificationCapture.AES`), caps at `300` entries.
- `FinanceNotificationCaptureModule.kt`: exposes `hasAccess`, `openAccessSettings`, `getCapturedNotifications`, `removeCapturedNotifications`.

### Android 16 Back Navigation Root Cause
- In React Native `0.79.6`, `ReactActivity` relies solely on deprecated `Activity.onBackPressed()`. It does **not** register an `OnBackPressedCallback` with `ComponentActivity.getOnBackPressedDispatcher()`.
- `react-native-screens` disables native Android back handling (`nativeBackButtonDismissalEnabled = false`, `gestureEnabled = false`), delegating to JS (`BackHandler` via `expo-router/build/fork/useBackButton.native.js`).
- `FragmentManager` registers its own `OnBackPressedCallback` that is `isEnabled = false` because `ScreenStack` uses `commitNowAllowingStateLoss` (zero FragmentManager back stack entries).
- Consequently, `onBackPressedDispatcher.hasEnabledCallbacks()` is **`false`**. On **Android 16** (and Predictive Back / `OnBackInvokedDispatcher`), the system immediately pops/exits the Activity without invoking `ReactActivity.onBackPressed()` or JS `BackHandler`, even when `router.canGoBack()` is `true` (such as on `/alerts`).

---

## 5. SMS Auto-Sync Engine Audit

### Current Pipeline (`FinanceSmsReceiver.kt` -> `lib/smsAutoSync.ts` -> `lib/smsTracker.ts`)
- **Works well:** Encrypted local capture queue, conservative default (`enabled: false`, explicit opt-in), non-completed transaction rejection (`OTP`, `payment request`, `due`, `failed`, `pending`, `promo`), compatibility-aware account matching (`chooseAutomaticImportAccount`).
- **Missing / Broken for FinanceOS 2.0:**
  1. No sender verification (DLT header patterns, trusted bank sender IDs, user sender rules).
  2. No classification distinction for **Reversals**, **Refunds** (currently added as `"income"`), **Self-Transfers**, **Credit Card Bill Payments**, **Balance-Only SMS** (still captured in Kotlin if it contains `"balance"` + bank keyword!), **ATM Withdrawals**, **Failed/Pending status logging**.
  3. No extraction of **time**, **currency**, **available balance**, or **UPI VPA / merchant normalization**.
  4. Weak fingerprint fallback (32-bit FNV-1a hash when reference missing; `FinanceSmsReceiver` hashes `postedAt` timestamp which differs between SMS and notification).
  5. No sync history, failed/rejected message diagnostics log, sender rules UI, or cross-source deduplication between SMS and Notification for the same transaction.

---

## 6. AI / Gemini Copilot Audit

- `lib/copilotEngine.ts` is 100% deterministic local string matching (`lower.includes(...)`), with zero LLM/Gemini integration.
- No Supabase Edge Function exists for Gemini (`gemini-copilot` missing).
- No structured JSON extraction for natural language queries, transaction search, anomaly detection, budget recommendations, or voice parsing.

---

## 7. Voice & Background Microphone Audit

- No voice capture module, speech recognition integration, multilingual Hinglish/Hindi/Marathi parser, multi-expense splitter, clarification workflow, voice edit/undo command handler, or Android microphone foreground service (`FOREGROUND_SERVICE_MICROPHONE`) currently exists.

---

## 8. Supabase Database & Backend Audit

### Existing Schema (`supabase/migrations/20261018110114_financeos_init.sql`)
- **11 tables present:** `accounts`, `transactions`, `assets`, `liabilities`, `goals`, `budgets`, `net_worth_snapshots`, `holdings`, `recurring_rules`, `investment_transactions`, `financial_connections`.
- **RLS:** Enabled on all 11 tables, using `for all using(auth.uid()=user_id) with check(auth.uid()=user_id)` (should be upgraded to `(select auth.uid()) = user_id` + `to authenticated` for query planner caching & role safety per Supabase Postgres best practices).
- **Edge Functions:**
  - `delete-account/index.ts` (validates JWT, deletes user via service role; **not wired into app UI**).
  - `financial-provider/index.ts` (returns 503 unconfigured).
- **Schema & Sync Gaps:**
  - Missing tables for `fixed_deposits`, `documents`, `savings_sweeps`, `categories`, `user_preferences`, `voice_transactions_meta`, `sms_sync_logs`, `sms_sender_rules`, `reconciliation_links`, `ai_analyses`, `listening_schedules`, `audit_logs`.
  - Missing columns: `accounts.archived`, `accounts.account_number_tail`, `accounts.opening_balance`, `budgets.unused_action`, `transactions.currency`, `transactions.status`, `transactions.confidence`, `transactions.reconciled_with_id`, `transactions.voice_transcript`, `transactions.raw_source_hash`.
  - Critical client bugs in `lib/cloud.ts` (`\\d` regex bug, non-hex fallback UUID), `lib/syncEngine.ts` (camelCase payload mismatch, `"transaction"` vs `"transactions"` entity mismatch causing silent queue drops), and `lib/store.ts` (missing offline queue enrollment for non-add mutations).

---

## 9. Security & Privacy Audit Summary

- **No client-side secrets found:** `.env` only holds `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY`, and `EXPO_PUBLIC_AUTH_REDIRECT_URL`.
- **At-rest encryption:** Main ledger (`finance-os-data*`) is encrypted via `enc:v1:` with master key in `SecureStore` (`AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY`). Native notification/SMS capture uses AndroidKeyStore AES-256-GCM.
- **Gaps:**
  - `syncQueue` (`finance-os-sync-queue-v1`) stores unencrypted transaction payloads in `AsyncStorage`.
  - `appLock` flag stored in plain `AsyncStorage`; no PIN fallback or inactivity timeout.
  - No in-app Privacy Policy / Permission Dashboard / Account Deletion trigger / Voice audio zero-retention disclosure.
