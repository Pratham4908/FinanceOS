# FinanceOS 2.0

Privacy-first Personal Finance Operating System for Android, iOS, and Web built with Expo SDK 53, React Native 0.79, Zustand, encrypted local storage, Supabase, and the **Wealth Advisor** API integration.

## Architecture Overview

| Layer | Directory | Responsibility |
|---|---|---|
| **Presentation & Routing** | [app/](file:///c:/FinanceOS%20final/FinanceOS/app), [components/](file:///c:/FinanceOS%20final/FinanceOS/components), [constants/](file:///c:/FinanceOS%20final/FinanceOS/constants) | Expo Router screens, modals, themes, accessibility guards, and `ErrorScreen` boundary |
| **State Store** | [lib/store.ts](file:///c:/FinanceOS%20final/FinanceOS/lib/store.ts), [lib/storeModules/](file:///c:/FinanceOS%20final/FinanceOS/lib/storeModules) | Centralized Zustand state, user-scoped hydration, optimistic mutations, and automated savings/recurring execution |
| **Financial Engines** | [lib/finance.ts](file:///c:/FinanceOS%20final/FinanceOS/lib/finance.ts), [lib/budget.ts](file:///c:/FinanceOS%20final/FinanceOS/lib/budget.ts), [lib/networth.ts](file:///c:/FinanceOS%20final/FinanceOS/lib/networth.ts), [lib/investmentLedger.ts](file:///c:/FinanceOS%20final/FinanceOS/lib/investmentLedger.ts), [lib/reports.ts](file:///c:/FinanceOS%20final/FinanceOS/lib/reports.ts), [lib/xirr.ts](file:///c:/FinanceOS%20final/FinanceOS/lib/xirr.ts) | Double-precision (`round2`) ledger math, net worth, rollover/sweep budgets, XIRR, weighted-average cost replay, and FD projections |
| **Wealth Advisor** | [lib/advisorConfig.ts](file:///c:/FinanceOS%20final/FinanceOS/lib/advisorConfig.ts), [lib/advisorService.ts](file:///c:/FinanceOS%20final/FinanceOS/lib/advisorService.ts), [lib/copilotEngine.ts](file:///c:/FinanceOS%20final/FinanceOS/lib/copilotEngine.ts), [api/advisor.ts](file:///c:/FinanceOS%20final/FinanceOS/api/advisor.ts) | Grounded financial Q&A, smart pattern insights, executive briefs, NL transaction search, voice parsing, and receipt scan with automatic model failover and offline deterministic fallback |
| **SMS & Voice Ingestion** | [lib/smsTracker.ts](file:///c:/FinanceOS%20final/FinanceOS/lib/smsTracker.ts), [lib/smsPresets.ts](file:///c:/FinanceOS%20final/FinanceOS/lib/smsPresets.ts), [lib/smsAutoSync.ts](file:///c:/FinanceOS%20final/FinanceOS/lib/smsAutoSync.ts), [lib/voiceParser.ts](file:///c:/FinanceOS%20final/FinanceOS/lib/voiceParser.ts), [lib/voiceCommands.ts](file:///c:/FinanceOS%20final/FinanceOS/lib/voiceCommands.ts) | DLT/sender verification, OTP/promo/failed/pending suppression, EN/HI/MR/Hinglish voice capture, and Voice+SMS duplicate reconciliation |
| **Security & Sync** | [lib/secureLedgerStorage.ts](file:///c:/FinanceOS%20final/FinanceOS/lib/secureLedgerStorage.ts), [lib/pinLock.ts](file:///c:/FinanceOS%20final/FinanceOS/lib/pinLock.ts), [lib/cloud.ts](file:///c:/FinanceOS%20final/FinanceOS/lib/cloud.ts), [lib/syncEngine.ts](file:///c:/FinanceOS%20final/FinanceOS/lib/syncEngine.ts), [lib/realtime.ts](file:///c:/FinanceOS%20final/FinanceOS/lib/realtime.ts) | Authenticated local storage envelopes, salted PBKDF2 App PIN with progressive lockout, dependency-ordered offline queue, and user-isolated Supabase Realtime |
| **Android Native** | [android/app/src/main/java/com/personal/financeos/](file:///c:/FinanceOS%20final/FinanceOS/android/app/src/main/java/com/personal/financeos) | Native Notification Listener, SMS Receiver, Continuous Voice Detector, Foreground Service, Alarm schedules, and APK SHA-256 verification |
| **Backend (Supabase & Web)** | [supabase/migrations/](file:///c:/FinanceOS%20final/FinanceOS/supabase/migrations), [supabase/functions/](file:///c:/FinanceOS%20final/FinanceOS/supabase/functions), [api/advisor.ts](file:///c:/FinanceOS%20final/FinanceOS/api/advisor.ts) | Owner-scoped RLS policies, stale-version conflict triggers, private `finance-vault` Storage policies, `delete-account`, and `financial-provider` gateway |

## Verification & Build Commands

```bash
npm install
npm run release:gate     # release:audit + manifest:check + tsc --noEmit + jest --runInBand + eslint + expo-doctor
npm run build            # Exports responsive Web SPA bundle to dist/ (Vercel routes /api/advisor separately)
npm run package:apk      # Compiles release Android APK and signs v2/v3 -> FinanceOS-release.apk
```

## Documentation

- [docs/ARCHITECTURE.md](file:///c:/FinanceOS%20final/FinanceOS/docs/ARCHITECTURE.md)
- [docs/SECURITY_REVIEW.md](file:///c:/FinanceOS%20final/FinanceOS/docs/SECURITY_REVIEW.md)
- [docs/SMOKE_TEST.md](file:///c:/FinanceOS%20final/FinanceOS/docs/SMOKE_TEST.md)
- [supabase/MIGRATION_DOCS.md](file:///c:/FinanceOS%20final/FinanceOS/supabase/MIGRATION_DOCS.md)
- [USER_GUIDE.md](file:///c:/FinanceOS%20final/FinanceOS/USER_GUIDE.md)
