# FinanceOS Pre-launch Audit Report

Audit date: 26 November 2026

Project: FinanceOS (com.personal.financeos)

Last confirmed phone build: versionCode **2033** installed on the Realme RMX3998 (Android 15), with app data preserved. After force-stop and relaunch, Home content was visible and tour controls were absent.

## Current audit results — 26 November 2026

This section describes the current source and installed phone build (2033). Older audit records remain below as historical context.

### Inventory and coverage

- **Route inventory:** 43 TSX files under app/ (39 screen routes, 3 layouts, and 1 not-found route).
- **Feature inventory:** 13 groups — Home and navigation; Activity and transactions; budgets and Savings; accounts; goals; fixed deposits; assets/liabilities/investments; SMS and notification import; recurring rules/background processing/calendar/alerts; insights/analytics/reports; import/export/documents/backup; Money Coach; authentication/privacy/settings/app tour.
- **More navigation:** all 17 destinations were opened on the phone and returned to More on version 2030: SMS Parser, Accounts & Banks, Data & Backups, Financial Documents, Savings & Wealth Vault, Fixed Deposits, Recurring Subscriptions, Calendar & due dates, Assets, Liabilities, Investments, Wealth analytics, Reports, Insights, Alerts, Net worth, and System Preferences. Return to Home also passed. On version 2032, Home → More → SMS Parser and the Accounts Archived filter were checked.
- **Interactive control inventory:** 1,317 JSX control component tags and 748 handler attributes were counted in the source. These are static counts, not unique buttons or proof that each control was manually pressed.
- **Manual device checks:** the 27-step guide was traversed on build 2029; all 17 More routes and their back paths and the UPI expense account suggestion were checked on 2030. On 2032, the Accounts Archived filter displayed its empty state. On installed build 2033, SMS Parser displayed **Review only**, with **Automatically add clear finance transactions** unchecked; the switch was left untouched. A force-stop/relaunch returned to Home, with no tour controls visible, confirming the completed tour stayed dismissed. Existing captured alerts remained in review; none were imported. No account delete, transaction save, or real SMS event was performed. These are sampled journeys, not an exhaustive click of every control.
- **Automated verification:** full suite: 326 test suites / 884 tests passed. After the final status-color and message-copy adjustment, the three focused suites (28 tests), TypeScript, and ESLint passed. Release audit and Android manifest check passed.
- **Tracked issue log:** 24 entries: 23 application fixes and 1 deferred dependency upgrade. See the issue table below.
- **Data safety:** no financial transaction, account, budget, savings transfer, or investment record was added, edited, deleted, or transferred. SMS/notification permissions were not changed. Automatic import was safely migrated to off because the older preference did not record an explicit user choice.

### Changes covered by this audit

- **UPI account selection:** payment method and account are now separate. UPI suggests a saved bank account, then a wallet; Cash uses a cash account, and card methods select matching account types. The form names the balance that will change and blocks saving when no compatible account exists. The device form was opened and checked without saving.
- **Automatic message import:** one shared on/off control appears in Settings and SMS Parser. It starts off; earlier installs that lacked a record of explicit user choice migrate off. Android capture permission remains separate from permission to write ledger entries.
- **False-positive protection:** both the app parser and Android capture filter reject payment requests, due/reminder notices, failed or pending items, OTPs, and promotion/referral/gift messages. Only completed transaction signals are eligible. Unclear messages remain in review.
- **Account assignment:** unmatched messages no longer silently use the first or only account. **No fallback · Review unmatched** is the default; a user can deliberately select a fallback. Manual imports also require a selected account when the message does not identify one.
- **Account removal with history:** Delete offers archive when an account has transactions. It leaves the ledger history intact, removes the account from active choices, and adds an Archived filter with Restore. Recurring and Savings references still have to be cleared first.
- **First-use guide:** expanded to 27 button-and-feature steps. Continue and Back move the app to the related screen behind the guide; Skip and Finish return to Home. The guide remained dismissed after force-stop/relaunch. One outdated location label was corrected to point to the App lock setting.
- **Individual privacy controls:** per-account balance masking is available in addition to the global balance mask. Page visibility can be switched individually in Settings; hidden pages retain their data and are blocked from direct opening. The visibility list was checked; its switches were not changed during the final phone sweep.
- **Optional app lock:** opt-in phone authentication uses the Android fingerprint/face/device credential prompt and leaves the FinanceOS account password separate. The native module and Android permissions are in the release. App lock remains disabled on the phone; enabling it would require a personal authentication prompt, so that protected action was not performed.
- **Navigation and simplification:** More contains the remaining finance destinations and one System Preferences entry. Internal diagnostics and duplicate/unused pages removed earlier remain absent. All 17 More destinations were opened and returned to More on version 2030.
- **Build integrity:** versionCode 2033 built, signed with APK v2/v3, and installed as a data-preserving update. The Windows release build used the project’s current architecture override; a supported-host check for the configured new architecture remains open.

### Final verification

| Check | Result |
|---|---|
| Release audit | Passed; 0 findings. |
| TypeScript | Passed. |
| Automated tests | 326 suites / 884 tests passed; 0 failures. |
| ESLint | Passed. |
| Android manifest | Passed; no missing declared packages. |
| Android release | Gradle build succeeded: 357 tasks (45 executed, 312 up-to-date); Metro bundled 1,213 modules and copied 46 assets. APK v2/v3 signatures verified. |
| Phone install and relaunch | VersionCode 2033 is installed on Realme RMX3998 / Android 15. After force-stop/relaunch, Home content was visible, tour controls were absent, and the main app activity was resumed. No app data was removed. |
| More navigation | All 17 More destinations opened and returned to More; More → Return to Home also passed. A transient stale accessibility snapshot during one transition was retried and the route was confirmed directly. |
| App tour | All 27 guide steps and Back/Continue/Finish were checked on version 2029. On version 2030, the completed guide stayed dismissed after launch/relaunch. |
| UPI expense | Payment method UPI showed a saved bank account selected under Paid from account. No amount or description was entered and nothing was saved. |
| Automatic import | On build 2033, SMS Parser displayed **Review only** with **Automatically add clear finance transactions** unchecked. The switch was not changed; captured items remained queued, no item was imported, and no Android permission setting was changed. |
| Account archive | Accounts Archived filter opened on build 2032 and displayed its empty state. Archive/restore behavior and safeguards were exercised by tests; Delete was not tapped on the phone to protect saved records. |
| App lock | Optional switch remains off. Unit tests pass; the phone authentication prompt was not triggered. |
| Accessibility spot check | Tour controls and screen labels were exposed in Android’s accessibility tree. This is not a complete screen-reader, keyboard, contrast, or WCAG 2.2 AA audit. |
| Runtime errors | Sampled post-install Android log had no React Native or Android fatal error matches. This is not a full error-free guarantee. |
| Dependency audit | npm audit --omit=dev reports 16 moderate, 0 high, and 0 critical advisories. A major SDK migration is still required for the reported remediation. |
| Backend/messages | No real bank SMS/notification or Supabase write was triggered; remote service behavior remains unverified. |
| Data changes | None to financial records. Version 2033 was last seen on Home after force-stop/relaunch. |

### Issue table

| Page/feature | Problem | Severity | Fix applied | Retest result |
|---|---|---:|---|---|
| Message capture in Settings | Reopened panel used first-time setup wording and showed duplicate close actions | Medium | Added Settings-specific wording and one Done action when permissions are already granted | Version 2026 displayed the correct statuses and one Done button. |
| Money Coach spending summary | Transfer-like expense text could be mistaken for ordinary spending | Medium | Added a review note without changing the record | Unit test passed and warning was seen on device version 2027. |
| Quick Action → Money Coach | Launcher label implied an AI service that was not configured | Low | Renamed it to Money Coach and clarified its local behavior | Opened on device version 2027. |
| Data & Backups | Import/export controls lacked explicit accessibility roles and labels | Medium | Added roles, labels, and hints | Android accessibility tree identified the labeled buttons; no file action was triggered. |
| More → Preferences | Security & Privacy duplicated Settings privacy controls | Low | Removed duplicate page; kept privacy settings and credential guidance in Settings | More showed one System Preferences destination. |
| Data & Backups navigation | Backup/import/export entry points were split across duplicate pages | Low | Consolidated them into Data & Backups | More → Data & Backups → More passed on device. |
| More-only routes | Closing selected pages could return to Home instead of More | High | Added route wrappers and a direct More return path | All 17 More page open/back cycles passed on version 2030. |
| Automatic SMS account assignment | Ambiguous or conflicting bank details could select an unsafe fallback | High | Match known issuer/account endings and leave uncertain messages for review | Routing unit tests pass; no live bank message was generated. |
| SMS fallback account control | Similar account names made the destination unclear | Medium | Show account and institution in choices | Labels are covered in source and tests; no fallback was changed. |
| Automatic import switch | Users had no direct on/off control on the parser and old installs could inherit an implicit on state | High | Added one shared Settings/SMS Parser switch; defaults and legacy implicit preferences migrate off | Switch shown off on version 2032; preference migration/on-off/subscription tests pass. No real SMS import was run. |
| SMS parser false positives | Generic action words could treat requests, reminders, pending payments, OTPs, and promotions as ledger activity | High | Require a completed transaction signal; reject common non-transaction and promotion patterns in JS and Android capture | Added rejection and completion cases; full test suite passes and Android release compiled. Real bank message formats remain unverified. |
| Manual SMS account choice | The parser silently selected the first saved account, including when it was a cash wallet or the only account | High | Removed implicit first/sole-account selection; unmatched imports require an explicit account or user-selected fallback | Routing tests pass for single and multiple accounts; no transaction was saved on the phone. |
| Account deletion with history | Delete refused any account referenced by transaction history and gave no safe removal path | Medium | Offer archive for transaction-linked accounts; preserve ledger history and provide Archived/Restore controls; block recurring/Savings references | Store tests pass for archive, restore, history retention, and reference blocking. Phone delete was intentionally not tapped. |
| Provider Connections | Page implied a bank integration that was not configured | Medium | Removed the page, links, and unused provider code | No Provider Connections destination remains. |
| Duplicate cloud page | Supabase status duplicated Settings | Low | Removed duplicate and retained sync status in Settings | Duplicate route removed; no cloud request made. |
| More access | Home needed a clear path into More and back | High | Added Home-header access, grouped destinations, and Return to Home | Home → More → page → More and More → Home passed. |
| Settings reset | Whole-ledger reset could erase data without clear safeguards | High | Removed the destructive reset control | Current Settings does not offer this action. |
| Payment method/account mapping | UPI could reduce Cash or the wrong wallet balance | High | Added compatible account suggestions, explicit Paid from account, and validation | UPI selected the saved bank account in the form; automated mapping tests passed. No transaction saved. |
| First-use guide | Introductory tour did not explain individual controls clearly | Medium | Replaced it with a 27-step button-and-feature guide that routes to related screens | Every step plus Back/Continue/Finish passed on device version 2029. |
| Tour directions | App-lock step pointed to a removed Security & Privacy page | Low | Changed the instruction to More → System Preferences → App lock | Source test passed; updated step was traversed in the 27-step guide. |
| Account balances | Users could hide all balances but not one account at a time | Medium | Added per-account Hide/Show controls alongside the global mask | One account was hidden and restored on device in an earlier pass; new unit coverage passes. |
| More pages | Users could not individually remove pages they do not use | Medium | Added per-page visibility switches and a hidden-route guard | Visibility list opened on device; individual switches were left unchanged. Unit tests pass. |
| App privacy | No optional app-level phone authentication was available | High | Added opt-in Android fingerprint/face/device-credential lock; FinanceOS password stays separate | Native module and release permissions verified; switch remains off and authentication prompt was not manually tested. |
| Production dependencies | 16 moderate dependency advisories remain | Medium | No major upgrade attempted during this pass | npm audit confirms 16 moderate and no high/critical findings; coordinated SDK upgrade remains open. |

### Remaining limitations and final checklist

- [ ] Run a real incoming bank SMS and transaction notification through capture, account matching, duplicate detection, and ledger review. Bank formats vary; complete or mistake-free capture cannot be guaranteed.
- [ ] Test Supabase sign-in, CRUD, row-level isolation, session expiry, and cross-device refresh with a controlled account. No remote write was made in this pass.
- [ ] Exercise the app-lock fingerprint/face/device-credential prompt with the device owner. The feature remains off on this phone.
- [ ] Keep a separate eligible funding account and Savings destination before enabling a month-end ledger sweep. The sweep is not a bank transfer, and Android may delay it.
- [ ] Plan a coordinated SDK migration for the 16 moderate dependency advisories; do not apply a forced major upgrade without migration testing.
- [ ] Migrate the local ledger from unencrypted AsyncStorage to encrypted storage with a tested data migration before storing sensitive production records.
- [ ] Complete route-by-route control testing, all eight viewport widths on every route, iOS and major browser checks, full WCAG 2.2 AA review, slow/offline/API-failure journeys, large-data tests, and Lighthouse/runtime performance profiling.
- [ ] Fresh-install the app in a separate test profile to verify first-launch permissions and setup without clearing this phone’s user data.
- [ ] Verify the configured Android new architecture on a supported build host without the known Windows path-length constraint.
- [ ] No external generative AI provider is configured; Money Coach remains deterministic and local.

This report records sampled device journeys and source/test inventories. It does not claim that all 39 screen routes or all 1,317 statically counted controls were manually pressed or that the app has zero possible defects.
## Historical audit record

The FinanceOS-owned biometric/app-unlock feature and its route were removed. APK version 2011 opens on a clean Android emulator without a FinanceOS unlock prompt. The physical Realme phone has a separate Oplus App Lock that stopped the post-install launch at fingerprint verification; after the user chose to continue without phone access, it was left untouched. No attempt was made to bypass that phone security.

The latest source passes 326 Jest suites (865 tests), typecheck, lint, release audit, and Expo Doctor. Android export and APK signing passed; version 2011 was installed on the emulator only. The emulator retest found and fixed an auth-prefill bug: an invalid email from Login was being placed in Signup's optional phone field. The fixed handoff passes on the emulator for both email and phone routes. The signed APK is `FinanceOS-release.apk` (88,895,488 bytes; v1/v2/v3 signatures verified).

The audit also found 20 high and 15 moderate npm advisory paths in the current dependency graph. Addressing these appears to require an Expo SDK dependency migration; no breaking SDK upgrade was attempted during this pass. A desktop web preview also rendered a blank page at `/`, so web runtime remains unresolved. This report does not claim that all routes and each of the 1,384 interactive JSX nodes were individually clicked.

## Coverage and inventory

- **Pages/routes:** 51 screen modules and 3 layout modules (54 files under `app/`). The route list is below.
- **Feature groups:** 13: dashboard; activity and transactions; budgets; goals and savings; accounts and connections; recurring payments and calendar; assets and investments; analytics and reports; automation and alerts; Money Coach; data and backup; documents; authentication, security, settings, and diagnostics.
- **Interactive controls:** 1,384 static JSX interactive-node openings counted across `app/` and `components/`; 795 `onPress`, `onSubmitEditing`, and `onValueChange` handler attributes counted. These are source inventory counts, not a count of controls manually operated.
- **Manual interaction checks:** 31 targeted checks on the connected phone's version 2009 build and 24 auth/validation checks across emulator builds 2010/2011. The phone checks covered the four primary tabs, Quick Actions routes, empty transaction validation, SMS/manual import messaging, Money Coach local response, Activity filters/search, transaction detail, and cancelling delete. Emulator checks covered the welcome screen, Login mode switches, show/hide password, empty/invalid validation, password recovery routes, Signup email/phone prefill, and invalid signup/password handling. No successful authentication, recovery email, or account creation was attempted.
- **Responsive checks:** Signup was checked at 320, 375, 425, 768, 1024, 1280, 1440, and 1920 CSS pixels without horizontal overflow. These are eight additional viewport checks, not a complete per-route responsive matrix.
- **Recorded case total:** 865 automated tests + 55 direct app checks + 8 viewport checks = 928 checks. This does not include release/build/security commands as individual test cases.
- **Not covered:** every route and control, all CRUD paths, all eight widths on every route, screen readers, all major browsers, and complete regression of the latest APK on the physical phone.

## Test and build results

| Check | Result |
|---|---|
| Release audit | Passed; 0 findings |
| TypeScript | Passed |
| Jest | 326 suites passed; 865 tests passed; 0 failed |
| ESLint | Passed |
| Expo Doctor | 17/17 checks passed |
| Android export | Passed; 1 Android bundle, 44 assets; Hermes bundle 4.67 MB |
| APK packaging/signing | Passed; versionCode 2011; 88,895,488 bytes; v1/v2/v3 signatures verified |
| Emulator install/runtime | Version 2011 installed and opened to the Auth screen without a FinanceOS lock. Auth validation and email/phone prefill handoff were exercised. |
| Physical phone | Version 2010 installed successfully, but launch was intercepted by the separate Realme/Oplus fingerprint lock. No phone interaction was performed after the user chose to continue without phone access. |
| Web preview | Expo web bundling completed, but the browser showed a blank page at `/`; web runtime is unresolved. |
| Dependency audit | `npm audit --omit=dev`: 35 advisory paths (20 high, 15 moderate, 0 critical). A non-breaking fix was not available from the dry run. |

**Automated test count:** 865 executed, 865 passed, 0 failed. Including 55 direct app checks and 8 responsive viewport checks, 928 checks are recorded above.

## Issues found and fixes

**Issue count:** 16 detailed issue rows; 14 have implemented fixes and 2 remain unresolved (web startup and dependency advisories). External service/security and test-coverage blockers are listed separately below.

| Page/feature | Problem | Severity | Fix applied | Retest result |
|---|---|---:|---|---|
| FinanceOS app unlock | Biometric screen blocked app startup and could strand the user on a blank screen | High | Removed the app-lock route, guard, state, native dependency, and controls; migrated old preferences while keeping Privacy Mode | Version 2011 opened on a clean emulator without the FinanceOS prompt. The physical phone's separate OEM App Lock still requires its owner. |
| Quick Actions routing | Expense and Income did not open their matching forms; Transfer did not route to its flow | High | Added action-to-route mappings and regression coverage | Tests passed, and Quick Actions opened on the phone. Five route mappings are covered in tests. |
| Quick Actions mobile placement | Labels and close control overlapped the bottom tab bar on a real phone | Medium | Anchored the fan above the tab bar using safe-area dimensions; gave labels a single-line width | Visual layout was checked on the phone's version 2009 build; full automated suite and export passed. Version 2011 is installed only on emulator. |
| Budgets empty state | Duplicate Add actions and an overlapping floating action made the empty state confusing | Medium | Removed the duplicate/overlapping add affordance; retained the empty-state Create action and the normal header action when budgets exist | Budget list, empty state, and scroll reach were checked on the phone's version 2009 build. |
| Goals dark theme | Goal cards and empty state used hard-coded light colors, reducing legibility | Medium | Replaced hard-coded surfaces/text colors with theme colors and borders | Dark-theme empty state was checked on the phone's version 2009 build; full suite passed. |
| Authentication | Guest routing and auth control names/roles were inconsistent | Medium | Corrected route behavior and added accessible labels, roles, and selected states | Login, Signup, reset navigation, invalid-input feedback, and viewport checks passed on emulator/web smoke paths. |
| Product navigation | Too many top-level destinations and an unnecessary Premium route made the core flow harder to scan | Medium | Kept four core tabs, grouped secondary destinations, and removed the Premium route | Typecheck, lint, route checks, and full suite passed. |
| Provider setup | A mock provider could suggest a real financial connection had succeeded | High | Removed the mock provider; provider readiness now reports missing credentials | Automated checks passed; real provider workflow still unavailable without credentials and deployed service. |
| Auth welcome copy | “Next-Gen”/“ultra-private” and “Device lock available” overclaimed capabilities after the FinanceOS lock was removed | Medium | Replaced those claims with a plain description of tracking finances in one place | Version 2011 emulator screen and accessibility tree show the updated copy. |
| Dependency security | High-severity `image-size` parser advisories affected Metro | High | Pinned patched `image-size` 2.1.0 and added a guarded compatibility adapter | Release audit, Android export, and full suite passed. |
| Android packaging | Packager used stale ADB discovery behavior and installed to every connected device | Medium | Added a target-device option and advanced the APK version code to 2011 | Signed APK installed successfully on `emulator-5554` only; the physical phone was not changed for this build. |
| Bill Splitter | A zero/uninitialized amount produced ₹0 and NaN percentages; sample participants and fake UPI links suggested unsupported payment behavior | Medium | Reset modal state from the selected transaction, validate finite positive amounts, remove fake participants/UPI links, and disable actions until a valid split exists | Focused tests and full suite passed; Android split action is now limited to expense rows. No real transaction was created. |
| Transfer transaction actions | “Split” appeared for transfers, where expense splitting does not apply | Medium | Restrict Split to expense rows and resize the swipe action area to match available actions | Unit tests and full suite passed; latest emulator has no authenticated transaction data, so this gesture was not rechecked there. |
| Auth prefill handoff | An invalid email from Login could appear in Signup's optional phone field because routes guessed identity from `@` | Medium | Carry explicit email/phone type through routes and prefill only the matching field | Version 2011 emulator retest passed for both email and phone handoffs; four regression tests pass. |
| Web startup | Root browser page rendered blank after the web bundle completed | High | No source fix applied; diagnose browser runtime before claiming web support | Unresolved: local browser showed a blank page and no usable accessibility tree. |
| npm dependencies | Current dependency graph includes 20 high and 15 moderate advisories | High | No major Expo SDK upgrade attempted because it changes the app toolchain and dependency set | `npm audit --omit=dev` still reports 35 paths; a safe non-breaking remediation was not identified. |

## Backend and database

- Supabase URL and public client key are configured through the environment. The public anon key is intended for client use; it is not a service-role secret.
- A prior read-only review found 10 public finance tables with row-level security enabled and no stored rows. An anonymous REST read returned HTTP 200 with no rows. Signed-in CRUD, refresh persistence, authorization boundaries, and cross-user isolation have not been manually verified end to end.
- Financial-provider credentials are missing. The local `financial-provider` and `delete-account` Edge Functions are not deployed, so those workflows cannot be confirmed.
- Local-only mode remains available. The financial ledger still uses AsyncStorage and is not encrypted at rest. Treat encrypted storage and a migration plan as a production blocker for sensitive financial records.

## Security findings

- FinanceOS biometric/app unlock code and its `expo-local-authentication` dependency were removed. Version 2011 opened on emulator without an app biometric prompt.
- The physical phone's separate Realme/Oplus App Lock intercepted launch at fingerprint verification. It is an operating-system setting, and no attempt was made to bypass it.
- `npm audit --omit=dev` currently reports 20 high and 15 moderate advisories (0 critical). Many affected paths are in Expo/React Native/Metro dependencies. Fixing the graph requires a coordinated SDK upgrade; do not use `npm audit fix --force` without migration planning.
- Supabase leaked-password protection was disabled during the prior read-only review and needs a project-owner settings change.
- Release checks found no leaked secret names. Signing credentials are stored in ignored local configuration. Production auth/session expiry and access control still require a valid test account.
- Android's install verifier reported “No risks found” for the approved phone install and the update succeeded; device-wide verification remains enabled. Version 2011 was installed on emulator only.

## UI, responsive design, accessibility, and performance

- **Responsive:** Signup showed no horizontal overflow at eight specified widths. Phone smoke checks were performed on a 1080×2400 Android device (roughly 393×873 logical pixels). Other pages were not checked at every width.
- **Visual:** Auth copy, Goals theme contrast, duplicate budget actions, and Quick Actions overlap were corrected. Auth UI was inspected on emulator; latest APK was not launched on the physical phone.
- **Accessibility:** Auth, navigation, and Quick Actions have accessible names/roles/hints. A complete WCAG 2.2 AA contrast, keyboard, focus-order, and screen-reader audit was not performed.
- **Performance:** Android Hermes bundle is 4.67 MB and APK is about 88.9 MB. No Lighthouse report, full startup profile, or large-dataset benchmark was recorded.
- **Compatibility:** Android phone v2009 and emulator v2011 were used. The web preview displayed blank content after bundling. Firefox, Edge, Safari, iOS, and Android browser behavior remain unverified.
- **Offline/resilience:** unit tests cover financial utilities, filtering, idempotency, and storage behavior, but live offline/slow-network/server-failure journeys were not run against deployed backend services.

## Unresolved items and final checklist

- [ ] To inspect the latest build on the physical phone, clear its Realme App Lock with the owner's fingerprint or privacy password. The user chose to continue without phone access, so version 2011 remains emulator-only.
- [ ] Diagnose and fix the blank Expo web page before claiming web support.
- [ ] Plan a coordinated Expo/React Native SDK upgrade to address the current 20 high and 15 moderate npm advisory paths. This is a major dependency migration and was not applied.
- [ ] Migrate the local ledger to encrypted storage with a tested data migration before using sensitive financial records in production.
- [ ] Configure and deploy the financial provider and account deletion services; verify signed-in workflows with test credentials.
- [ ] Verify Supabase signed-in CRUD, RLS isolation, session expiry, and leaked-password protection with a controlled test account; leaked-password protection was disabled in the prior review.
- [ ] Complete route-by-route control testing, full responsive checks on every route, WCAG 2.2 AA checks, real offline/slow-network tests, and the browser/device matrix.
- [ ] Record Lighthouse and large-dataset performance results.

## Route/page modules

There are 51 screen modules and 3 layouts. The retired `/lock` and `/premium` modules are not present.

- `app/(tabs)/accounts.tsx`
- `app/(tabs)/ai.tsx`
- `app/(tabs)/analytics.tsx`
- `app/(tabs)/assets.tsx`
- `app/(tabs)/budgets.tsx`
- `app/(tabs)/goals.tsx`
- `app/(tabs)/home.tsx`
- `app/(tabs)/more.tsx`
- `app/(tabs)/transactions.tsx`
- `app/accounts.tsx`
- `app/alerts.tsx`
- `app/audit.tsx`
- `app/auth/forgot-password.tsx`
- `app/auth/index.tsx`
- `app/auth/login.tsx`
- `app/auth/reset-password.tsx`
- `app/auth/signup.tsx`
- `app/backup.tsx`
- `app/budgets.tsx`
- `app/calendar.tsx`
- `app/connections.tsx`
- `app/copilot.tsx`
- `app/data.tsx`
- `app/device-qa.tsx`
- `app/diagnostics.tsx`
- `app/documents.tsx`
- `app/error.tsx`
- `app/fixed-deposits.tsx`
- `app/goals.tsx`
- `app/health.tsx`
- `app/index.tsx`
- `app/insights.tsx`
- `app/investment-ledger.tsx`
- `app/investments.tsx`
- `app/liabilities.tsx`
- `app/networth.tsx`
- `app/qa.tsx`
- `app/realtime.tsx`
- `app/reconciliation.tsx`
- `app/recurring.tsx`
- `app/release.tsx`
- `app/reports.tsx`
- `app/savings.tsx`
- `app/security.tsx`
- `app/settings.tsx`
- `app/sms-tracker.tsx`
- `app/status.tsx`
- `app/sync-queue.tsx`
- `app/sync.tsx`
- `app/upcoming-payments.tsx`

## Follow-up verification — 2026-11-29

This section records the latest transaction, Activity-filter, and SMS-capture work. It does not replace the earlier device and coverage notes above.

| Page/feature | Problem | Severity | Fix applied | Retest result |
|---|---|---:|---|---|
| Activity transaction details | Users could inspect or delete a transaction but could not correct its saved details | High | Added an edit sheet for amount, description, category, date, note, payment method, account, and transfer direction. It validates amounts/dates/accounts and applies edits through the existing balance-reversal store action. Investment and liability-linked records remain in their dedicated sections. | TypeScript and the complete 328-suite / 895-test run passed. New checks cover edit validation, expense balance correction, and transfer direction changes. No phone interaction was possible in this run. |
| Activity filters and timeline | Weekly keys could combine the same week from different years; the calendar opened to a fixed month; refunds and fees were not included in income/debit filters or totals; account and reference search was missing | Medium | Week selection now includes year, calendar opens to the current month, flow filters/totals count refunds as credits and fees/liability payments/investment purchases as debits, and search includes account name/institution plus transaction ID/reference. | Unit tests cover year-scoped weeks, account/reference search, and income/debit classification; full suite passed. |
| SMS/notification sync | Manual Sync only refreshed the queue; finance alerts for failed/pending/due events could be discarded before review; SMS-only access did not enable the sync control | High | Manual sync now refreshes the queue and runs safe auto-import when the user enabled it. Candidate capture now retains finance event alerts for review, while the parser still imports only clearly completed transactions. Sync status recognizes either SMS-receive or notification access; dismiss and duplicate handling now give safer feedback. | JavaScript checks and the Android release build passed; signed APK verified with v2/v3. Live SMS receipt and notification-listener behavior were not tested on a phone because no ADB device was connected. |

### Current SMS scope and package

- This build listens for **new incoming finance-related SMS broadcasts and new finance-app notifications** while the corresponding Android access is enabled. It does not read the existing SMS inbox: `READ_SMS` is not declared. Older messages and unrelated personal SMS are therefore not included, so this is not a claim that every historical inbox item is tracked.
- FinanceOS keeps unclear, pending, failed, or unmatched alerts for review; automatic import only records messages the parser recognizes as completed and that map to a safe account. A real notification event and account mapping still need on-device verification.
- The current release artifact is `FinanceOS-release-v2034.apk`, package `com.personal.financeos`, versionCode `2034`. This restores the original Android package ID and advances the prior versionCode 2033. Its v2/v3 signature verified, and its SHA-256 certificate fingerprint matches the project's public certificate PEM and the prior original-package APK. It was not installed because no authorized Android device was connected.

### Verification totals for this follow-up

- Release audit: passed with no findings.
- TypeScript: passed.
- Automated tests: 328 suites, 895 tests passed, 0 failed.
- ESLint: passed.
- Signed Android release build: passed.
- Manual phone checks in this follow-up: 0; USB debugging reported no connected devices.

### Remaining checks for this follow-up

- [ ] Install versionCode 2034 on the Android phone and test a newly arriving finance SMS and notification with auto-import both on and off; confirm ambiguous items remain in review and safe matches affect the intended account once.
- [ ] Decide separately whether historical SMS inbox scanning is required. It is not present in this build and would require adding broader SMS access and its own privacy/distribution review.
- [ ] Manually exercise edit/save/cancel on device for expense, income, refund/fee, and transfers; confirm edited amounts and account balances after relaunch.
- [ ] Visually check the edit sheet, Activity filters, and weekly calendar on narrow phones and tablets. Automated checks do not replace this UI review.
