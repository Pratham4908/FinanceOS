# FinanceOS source and release audit — updated 3 October 2026

## Assessment

FinanceOS has a working local-first personal-finance app and Supabase sync scaffolding. The Android SDK migration now builds a self-contained QA APK, but FinanceOS is not ready for a public production launch. Live Account Aggregator access, a regulated FIU path, real purchase verification, hosted-database verification, production signing, and device QA remain launch gates.

This audit inspected the existing OneDrive-synced FinanceOS checkout. Its working tree already contained extensive staged deletions and other changes before this pass. Those changes were preserved; the repository diff is not a clean audit baseline.

## October 3 completion pass
- Built FinanceOS-update-20261003.apk with the existing release key and verified its signer matches the earlier local release APK. This provides an in-place update candidate for that release; installation on a device and Play upload signing remain unverified.


- Removed the permanently disabled bank-connect action and duplicate/no-op Preferences controls. Auto-lock delay now persists and is enforced after the selected background interval; biometric lock cannot be enabled without an enrolled biometric or device credential.
- CSV import now validates required headers and rows, rejects invalid JSON backups instead of treating them as CSV, and reports skipped or duplicate rows accurately. Backup restore retains a destructive-action confirmation.
- The merged Android manifest now strips Expo FileSystem's legacy external-storage permissions; import/export relies on the system document picker and app-private cache.
- The release Gradle configuration now lets React Native locate the host Hermes compiler instead of pointing to a missing compiler path.
- TypeScript, ESLint, and the current Jest suite passed: 2 suites and 8 tests. A bundled ARMv7/ARM64 release-variant QA APK built for API 36 and its APK signature verified. It uses the Android debug certificate and has not been installed on a device.
- The aggregate `release:gate` could not run: `scripts/release-gate.mjs` and companion scripts are staged deletions while `package.json` still references them. Direct checks were run; the static audit, manifest check, and Edge Function syntax script were not run in this pass.

## Source, provider, and consent

- The app has local account and transaction management, budgeting, goals, and Supabase synchronization code.
- The production provider registry previously displayed a simulated “Finance OS Demo Bank” connector. It was removed from the production registry in this pass; its fixture remains available only as source code and is not a live integration.
- The India AA provider remains unavailable. The mobile app has no provider-specific consent callback, FI data fetch, token vault, or remote revocation flow. Connection metadata is stored in user-scoped AsyncStorage, not in the `financial_connections` table.
- The `financial-provider` Edge Function previously returned success-shaped responses for no-op `sync` and `disconnect` actions. It now reports `not_configured` for status and returns HTTP 503 for provider operations until an implementation is configured. The connection screen now distinguishes disabling the local FinanceOS record from withdrawing consent at an AA.
- The app supports manual finance entry plus CSV statement import. Import validates headers and transaction rows, and backup restore validates schema/content before replacing local records.

## Supabase and data security

- The mobile client uses the public Supabase key with PKCE and SecureStore-backed auth persistence. The local `.env` variable names were inspected without printing values; the configuration uses the legacy anon-key name and has no provider credentials configured. Do not place any Supabase secret/service-role key or provider client secret in the mobile app.
- The SQL schema defines ten user-owned finance tables with RLS policies keyed to `auth.uid()`. The additive migration adds indexes, a transaction external-ID uniqueness check, and a `financial_connections` metadata table with an owner policy. It has not been applied or verified against the hosted project.
- The migration checks duplicate transaction keys before adding a unique index and does not delete existing finance rows. It also alters named policies and should be verified against the actual staging schema first. The base `CREATE POLICY` statements are not rerunnable on an already initialized schema without policy-existence handling.
- Connection metadata is user-keyed but stored in AsyncStorage. Provider credentials and refresh tokens are not stored there. The `financial_connections` table intentionally contains metadata only.
- No remote database query, migration, account deletion, or production mutation was performed as part of this audit.

## Monetization

- No Play Billing client, subscription product mapping, server-side receipt verification, entitlement reconciliation, or purchase lifecycle handler is present.
- Any paid in-app premium functionality must use Play Billing unless an enrolled regional exception applies. Production purchase state needs backend validation and lifecycle handling, plus clear renewal/cancellation disclosures and a subscription-management link.

## Android and Play release

- The project uses Expo SDK 57 / React Native 0.86.3 with compile and target SDK 36. A bundled ARMv7/ARM64 release-variant QA APK now builds. The artifact is debug-key signed, so it is not a Play upload; production signing and Samsung J7 QA remain required. Google Play's API target requirement and the exact device behavior must still be confirmed during release preparation.
- Android version metadata is currently `0.1.0` / version code `1`; EAS production is configured for remote app-version sourcing and auto-increment. Confirm the Play Console package and version history before submission.
- Android backup is disabled. The merged manifest includes Internet, biometric/fingerprint, vibration, network-state, wake-lock, boot-receiver, and foreground-service permissions for the app and background-task dependencies. The legacy external-storage permissions are explicitly removed. A debug keystore is present; production signing must use the protected release credential path and must never be committed.
- The Play Console financial-features declaration, privacy policy, Data safety form, account-deletion URL, support contact, store listing, and signed Play upload artifact must be verified in the actual Play Console account.
- No Samsung J7 device QA was performed during this source audit. The Narzo personal device was not used.

## Current India provider research

- Sahamati states that FIU participation requires an entity regulated by one of the relevant financial-sector regulators. A TSP can provide the FIU platform and certification support, but does not replace the FIU's eligibility/license requirement. Setu's onboarding checklist explicitly asks for the FIU's license. FinanceOS must establish its own eligible regulated-entity path or partner with an eligible entity before production AA onboarding.
- Setu is the best first vendor to evaluate for this PFM use case: its current docs describe an FIU gateway, licensed AA partners, multi-AA routing, consent and data-fetch APIs, and PFM as a supported use case. FinBox documents FIU onboarding and AA-data processing and is a reasonable second vendor for commercial and product comparison. Public integration pricing was not found; request written pricing, minimums, support SLAs, data retention, and contract terms directly from each vendor.
- Sahamati's current participant roster lists SBI as a live FIP/FIU (snapshot dated 31 July 2026). The separate live FIP-AA mapping is updated daily and shows which AA routes currently support each FIP. SBI availability must be checked against that mapping and the selected AA at integration time; FinanceOS cannot claim an SBI connection today.
- Sahamati's FI-type list includes live deposit, recurring/term deposit, securities/mutual-fund, insurance, NPS, and GST data categories, with uneven participating-provider coverage. A particular user's data is only available where the provider, FI type, AA route, and consent all support it.
- No current Sahamati/ReBIT evidence was found for Amazon Pay wallet data as a standard live AA FI type. Keep Amazon Pay and other PPI wallet balances as manual or statement-imported data unless a provider documents an approved route.
- Sandbox data must be dummy data only. No real account, replica of production data, bank password, UPI PIN, or OTP should be used in a sandbox.

## Recommended launch order

1. Confirm FinanceOS's eligible FIU entity or regulated partner and purpose/consent model.
2. Obtain written onboarding, commercial, security, support, retention, and coverage details from Setu and FinBox; check the live SBI/AA matrix against the final vendor route.
3. Build the provider adapter on the server and test the full consent, notification, fetch, expiry, withdrawal, retry, and user-isolation lifecycle using sandbox dummy data.
4. Apply the database migration to staging only; test two separate users, duplicate transaction behavior, account deletion, and Supabase security/performance advisors before considering production.
5. Use the protected production signing path, verify package/version history, and complete device QA on the Samsung J7. Keep production signing keys out of the repository.
6. Add Play Billing with server-verified entitlements before charging for premium functionality; complete Play Console declaration and listing steps before submission.

## Primary references

- [Sahamati FIU/FIP eligibility and onboarding](https://sahamati.org.in/how-to-join-the-account-aggregator-network-to-share-and-access-financial-data/)
- [Setu FIU licenses and go-live checklist](https://docs.setu.co/data/account-aggregator/licenses-and-go-live/go-live)
- [Setu AA Gateway overview](https://docs.setu.co/data/account-aggregator/overview)
- [FinBox AA onboarding](https://docs.finbox.in/session-flow/aa-onboarding.html)
- [Sahamati live FIP-AA mapping](https://sahamati.org.in/fip-aa-mapping/)
- [Sahamati participant roster](https://sahamati.org.in/fip-fiu-in-account-aggregators-ecosystem/)
- [Sahamati FI types](https://sahamati.org.in/data-fi-types-available-on-aa/)
- [Expo SDK reference](https://docs.expo.dev/versions/latest/)
- [Google Play target API requirement](https://support.google.com/googleplay/android-developer/answer/11926878)
- [Google Play payments policy](https://support.google.com/googleplay/android-developer/answer/9858738)
- [Google Play financial features declaration](https://support.google.com/googleplay/android-developer/answer/13849271)
- [Google Play purchase backend guidance](https://developer.android.com/google/play/billing/backend)
- [Supabase Edge Function auth](https://supabase.com/docs/guides/functions/auth)
- [Supabase secure data guidance](https://supabase.com/docs/guides/database/secure-data)
