# FinanceOS 2.0 — Bug & Issue Register

**Audit Date:** 2026-12-07  
**Severity Classification:** `Critical` | `High` | `Medium` | `Low`

---

## Critical Issues

| ID | Area | File(s) & Symbol(s) | Description & Root Cause | Impact |
|---|---|---|---|---|
| **BUG-001** | Android 16 Navigation | `android/app/src/main/java/com/personal/financeos/MainActivity.kt`, `node_modules/react-native/.../ReactActivity.java`, `AndroidManifest.xml` | `ReactActivity` (RN 0.79.6) only overrides deprecated `Activity.onBackPressed()` and registers **no** `OnBackPressedCallback` on `onBackPressedDispatcher`. `react-native-screens` sets `nativeBackButtonDismissalEnabled = false`. Because `onBackPressedDispatcher.hasEnabledCallbacks()` is `false`, Android 16 Predictive Back / `OnBackInvokedDispatcher` bypasses `ReactActivity.onBackPressed()` and exits the app even when `router.canGoBack()` is `true` (e.g., on `app/alerts.tsx`). | Physical Back button or Back gesture exits the entire app instead of navigating back. |
| **BUG-002** | Offline Sync Queue | `lib/store.ts` (`addTransaction`), `lib/syncEngine.ts` (`tableFor`, `processSyncQueue`) | `store.ts` calls `enqueueSync("transaction", ...)` (singular), while `syncEngine.ts` `tableFor` maps `"transactions"` (plural). `tableFor("transaction")` returns `undefined`, so `processSyncQueue()` immediately calls `removeSyncOperation(op.id)` and **silently discards queued offline transactions** without syncing to Supabase. | Offline transactions queued after failure are permanently lost from cloud sync. |
| **BUG-003** | Offline Sync Payload Mapping | `lib/syncEngine.ts` (`processSyncQueue`) | Even when entity name matches, `syncEngine.ts` spreads raw camelCase `op.payload` (`accountId`, `paymentMethod`, `date`, `monthlyLimit`, etc.) directly into Supabase `.upsert(row)`, which expects snake_case columns (`account_id`, `payment_method`, `transaction_date`, `monthly_limit`). | Queued offline writes fail PostgreSQL schema validation on retry. |
| **BUG-004** | SMS Balance-Only & Reversal Mishandling | `android/.../FinanceNotificationListenerService.kt` (`looksLikeTransaction`), `lib/smsTracker.ts` (`parseFinancialSMS`) | Balance-only notifications (`"Available balance in A/c..."`) pass `looksLikeTransaction()` because `"balance"` is in `hasFinanceEvent` & `hasFinanceContext`. Furthermore, `parseFinancialSMS` classifies `"refunded"` as `"income"` and does not reject/separate reversals (`reversed`, `reversal`, `chargeback`) or self-transfers, inflating income/spending metrics. | False-positive review noise and inflated income when reversals/refunds occur. |

---

## High Issues

| ID | Area | File(s) & Symbol(s) | Description & Root Cause | Impact |
|---|---|---|---|---|
| **BUG-005** | Cloud Date Regex Bug | `lib/cloud.ts` (`normalizeDate`, lines 280–290) | Regexes use double backslashes inside regex literals: `/^\\d{4}$/`, `/^\\d{4}-\\d{2}$/`, `/^\\d{4}-\\d{2}-\\d{2}$/`, matching literal `\d` instead of digits. Always falls through to `new Date(v)`. | Invalid/unexpected date parsing when syncing `purchaseDate` and date-only strings. |
| **BUG-006** | Invalid Fallback UUID Generation | `lib/cloud.ts` (`resolveCloudAccountId`, line 440) | Fallback UUID concatenation uses `localId.replace(/[^a-zA-Z0-9]/g, "")`, which allows non-hex characters `g–z`, producing invalid PostgreSQL `uuid` syntax and FK failures. | Cloud transaction insert fails when local account ID has letters outside hex range. |
| **BUG-007** | Missing Offline Queue for Mutations | `lib/store.ts` (`updateTransaction`, `deleteTransaction`, `addAccount`, `updateAccount`, `deleteAccount`, `addBudget`, `addGoal`, `addAsset`, `addLiability`, `addHolding`, `addRecurring`, `payLiability`) | Almost all store mutations call cloud functions with `.catch(() => {})` and never enqueue failed operations to `syncQueue`. | Edits, deletes, and non-transaction entities created offline never sync upon network recovery. |
| **BUG-008** | Missing Navigation Back Controls on Wrapped Routes | `app/(tabs)/accounts.tsx`, `app/(tabs)/assets.tsx`, `app/(tabs)/analytics.tsx` | `app/accounts.tsx`, `app/more-assets.tsx`, and `app/more-analytics.tsx` re-export the tab components directly without a header back button. | When navigated from `More` (`app/finance-more.tsx`), users have no visible UI back button if hardware Back is unavailable or unexpected. |
| **BUG-009** | Missing Sender Verification & Cross-Source Dedupe | `android/.../FinanceSmsReceiver.kt`, `lib/smsTracker.ts`, `lib/smsAutoSync.ts` | `FinanceSmsReceiver` accepts any sender whose text matches keywords (no DLT/bank sender ID verification). Duplicate ID in `FinanceSmsReceiver` hashes `postedAt` timestamp, and `parseFinancialSMS` uses a 32-bit FNV-1a hash when reference ID is missing; SMS + UPI app notification for the same payment can create duplicates. | Potential spoofed SMS capture and duplicate transactions across SMS and notification listeners. |
| **BUG-010** | Unencrypted Sync Queue in AsyncStorage | `lib/syncQueue.ts`, `lib/appLock.ts` | `syncQueue` stores full transaction payloads (amounts, merchants, notes) as plaintext JSON in `AsyncStorage` instead of `writeSecureLedger`. `appLock.ts` stores lock flag in plain `AsyncStorage` without PIN fallback. | Sensitive offline transaction queue data stored unencrypted at rest. |
| **BUG-011** | Cloud Schema Drift (Budgets, Accounts Archive, FDs, Documents, Sweeps) | `supabase/migrations/20261018110114_financeos_init.sql`, `lib/store.ts`, `lib/cloud.ts` | `budgets.unusedAction`, `accounts` archive flag, `fixedDeposits`, `documents`, and `savingsSweeps` have no Supabase columns/tables. Reinstalling or signing in on a second device loses archived status, budget sweep mode, FDs, and savings sweeps. | Incomplete cross-device cloud backup and restore. |
| **BUG-012** | Supabase SQL Function Type Mismatch | `supabase/sync-server.sql` (`upsert_versioned_transaction`) | Parameter `p_id` is typed `text` and inserted into `transactions.id` (`uuid`) without casting, and `account_id` is omitted. | Calling `upsert_versioned_transaction` fails with Postgres type mismatch. |
| **BUG-013** | Android Build Architecture Mismatch & API 36 Edge-to-Edge | `android/gradle.properties`, `scripts/build-signed-apk.ps1`, `android/app/src/main/res/values/styles.xml` | `gradle.properties` sets `newArchEnabled=true` while `build-signed-apk.ps1` overrides `-PnewArchEnabled=false`; `styles.xml` relies on `windowOptOutEdgeToEdgeEnforcement` (`targetApi="35"`), deprecated/ignored in Android 16. | Release APK diverges from project config and risks Android 16 layout overlap under edge-to-edge enforcement. |

---

## Medium Issues

| ID | Area | File(s) & Symbol(s) | Description & Root Cause | Impact |
|---|---|---|---|---|
| **BUG-014** | SMS Date/Time Precision | `lib/smsTracker.ts` (`parseFinancialSMS`, lines 390–421) | Extracted dates hardcode `12:00 UTC` instead of extracting SMS timestamp (`HH:MM`) or preserving `postedAt` time-of-day. Available balance is also discarded. | Chronological ordering and voice+SMS time-window matching are inaccurate. |
| **BUG-015** | Realtime Listener Persistence Gap | `lib/realtime.ts` | `postgres_changes` callbacks update Zustand memory (`useFinanceStore.setState`), but never call `writeSecureLedger` / `persist` and do not filter by active user ID before applying. | Realtime updates are lost on cold app restart if no subsequent local write occurs. |
| **BUG-016** | RLS Policy Performance & Role Scope | `supabase/migrations/20261018110114_financeos_init.sql` | Policies use `using (auth.uid() = user_id)` without `(select auth.uid())` wrapper or `TO authenticated` clause. | Per-row `auth.uid()` re-evaluation on large queries; fails Supabase best-practice advisor checks. |
| **BUG-017** | Hardcoded Dark Alpha Colors in Light Mode | `app/(tabs)/more.tsx` (line 360), `app/copilot.tsx` (lines 374, 506, 597, 612), `app/investments.tsx` (line 320) | Uses `rgba(255, 255, 255, 0.05)`–`0.12` directly on Light Titanium cards where surface is `#FFFFFF`. | Subtle dividers and pill buttons disappear in Light theme. |
| **BUG-018** | Investments Screen Hardcoded Asset Class | `app/investments.tsx` (line 48) | `addHolding` hardcodes `assetClass: "equity"` with no UI selector for mutual funds, ETFs, bonds, gold, or SIPs, and no Edit holding flow. | Mutual fund / SIP users cannot classify holdings accurately. |
| **BUG-019** | Missing Account Deletion Client Flow | `supabase/functions/delete-account/index.ts`, `app/settings.tsx` | Server Edge Function exists, but no Settings UI invokes it or purges local encrypted storage cleanly. | Users cannot self-delete their account from the app. |
| **BUG-020** | `payLiability` Balance Mutation & Cloud Account Sync | `lib/store.ts` (`payLiability`, line 2208) | Updates `accounts` balance locally via `applyTransactionToAccounts`, but forgets `saveChangedAccounts(...)` and never syncs updated `liability.outstandingAmount` to cloud! | Cloud account balance and liability balance drift after debt payment. |

---

## Low Issues

| ID | Area | File(s) & Symbol(s) | Description & Root Cause | Impact |
|---|---|---|---|---|
| **BUG-021** | Stray Untracked File in Repo Root | `h -u origin financeos-local-version` | Accidental 50 KB file from an earlier shell command (`git pus` typo) in project root. | Repository clutter. |
| **BUG-022** | Duplicate `appTour` / `APP_TOUR_ROUTES` Warning | `app/(tabs)/home.tsx` & `app/_layout.tsx` | Both `app/_layout.tsx` and `app/(tabs)/home.tsx` independently read `hasSeenMessageCaptureSetup` and subscribe/manage first-run setup flags. | Minor redundant async storage reads on startup. |
| **BUG-023** | `Reports` Screen Timeframe Scope | `app/reports.tsx`, `lib/reports.ts` | Only monthly comparison is supported; daily, weekly, annual, savings, investment, and export actions are absent. | Limited reporting versatility. |
| **BUG-024** | Custom `Toast` / `Modal` Missing `onRequestClose` Consistency | `app/(tabs)/home.tsx`, `app/(tabs)/transactions.tsx` | Undo/action toasts and multi-select modes do not bind hardware Back dismissal before exiting screen. | Hardware Back closes screen instead of cancelling selection mode. |
