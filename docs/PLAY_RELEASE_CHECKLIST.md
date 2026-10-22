# FinanceOS Android release checklist

Updated 3 October 2026.

## Local build status

- TypeScript check, ESLint, and the current Jest suite pass. The current checkout contains 2 test suites and 8 tests.
- Android SDK 57 / React Native 0.86.3 targets Android API 36. `:app:assembleDebug` and `:app:assembleRelease` both completed successfully from a short-path local build copy.
- The QA APK is [FinanceOS-QA-20261003.apk](../android/app/build/outputs/apk/release/FinanceOS-QA-20261003.apk). It contains the bundled JavaScript, supports ARMv7 and ARM64, uses package `com.personal.financeos`, version `0.1.0` (code 1), and min SDK 24.
- The merged APK manifest targets API 36 and no longer includes the legacy external-storage permissions; file import/export uses the system document picker and app-private cache.
- The QA APK is signed with the Android debug certificate and is suitable for sideload QA only, not Play upload. It has not been installed or exercised on a device.
- `FinanceOS-update-20261003.apk` is a release-signed update candidate. Its certificate SHA-256 (`cc7707c84df0894fdeb3ff014ba00e3e85297acbef98be32926cdbaf8308832f`) matches the 25 September `app-release.apk`; the APK has package `com.personal.financeos`, version 0.1.0 (code 1), bundled JavaScript, and ARMv7/ARM64 libraries. APK SHA-256: `15593a69a6eb79fd2de6565e7c321a655d64e18c2e750d68abc1fbed3ee50f16`.
- The release-signed update APK has not been installed on a device. It should update the 25 September release in place when that build is installed; device QA and the Play upload signing path remain unverified.
- `npm run release:gate` cannot run in this checkout because `scripts/release-gate.mjs` and its companion scripts are staged deletions while `package.json` still references them. The individual checks above were run directly; the static release audit, manifest check, and Edge Function syntax script were not run in this pass.
- Gradle cannot clean generated Kotlin caches in the OneDrive-synced checkout, so the successful Android builds ran in an isolated local copy. No application source or finance data was changed by that workaround.

## Before a public Play release

- Use the protected production upload keystore and verify the Play Console package/version history. Never use the debug-signed QA APK for upload.
- Run the app on the dedicated Samsung J7 and complete UI, import/export, security-lock, offline, and account flows. Do not use the personal Narzo for testing.
- Apply `supabase/migrations/202609250001_financeos_rls_and_indexes.sql` to staging only; test user isolation, duplicate transaction handling, account deletion, and Supabase security/performance advisors before considering production. No hosted migration or production mutation was performed here.
- Deploy and verify the account-deletion Edge Functions in staging, then publish the verified web deletion URL in the Play Console. Confirm the project’s required Edge Function secrets without placing service-role credentials in the mobile app.
- Publish and verify the privacy policy, terms, support contact, Play listing, financial-features declaration, and Data safety answers.
- Complete the eligible FIU/regulated-partner path, AA vendor contract, certification, credentials, consent lifecycle, data-fetch flow, withdrawal/revocation, and user-isolation tests before presenting bank connections as live. The in-app AA entry remains marked as requiring setup; it is not a production integration.
- Add Google Play Billing and server-side purchase verification before charging for digital premium features.

The app’s local account, transaction, budget, goal, backup, and CSV statement workflows can be QA tested independently of these external launch gates.
