# FinanceOS 2.0

AI-powered, privacy-first Personal Finance Operating System for Android (Expo SDK 53 / React Native 0.79 / Supabase / Google Gemini Edge Proxy).

## Key Capabilities

- **Android 14–16 Navigation Stability**: Fixed hardware Back and predictive Back lifecycle dispatch in [MainActivity.kt](file:///c:/FinanceOS%20final/FinanceOS/android/app/src/main/java/com/personal/financeos/MainActivity.kt), [AndroidManifest.xml](file:///c:/FinanceOS%20final/FinanceOS/android/app/src/main/AndroidManifest.xml), and [navigationBack.ts](file:///c:/FinanceOS%20final/FinanceOS/lib/navigationBack.ts).
- **SMS Auto-Sync Engine v2**: DLT header & institution verification, custom trusted/blocked sender rules, 13-class classification (including OTP/promo/failed/pending/balance-only filtering, reversal income protection, credit card bill vs purchase routing, and self-transfer pairing), multi-signal deduplication, and encrypted sync/error diagnostics ([smsTracker.ts](file:///c:/FinanceOS%20final/FinanceOS/lib/smsTracker.ts), [smsAutoSync.ts](file:///c:/FinanceOS%20final/FinanceOS/lib/smsAutoSync.ts)).
- **Multilingual Voice Transaction Engine**: Tap-to-Talk and Continuous Open-App listening in English, Hindi (Devanagari), Hinglish, and Marathi, multi-expense splitting, clarification prompts, voice edit/undo commands, and 19+ category + custom category detection ([voiceParser.ts](file:///c:/FinanceOS%20final/FinanceOS/lib/voiceParser.ts), [FinanceVoiceModule.kt](file:///c:/FinanceOS%20final/FinanceOS/android/app/src/main/java/com/personal/financeos/FinanceVoiceModule.kt)).
- **Android Background Voice Foreground Service & Schedules**: Persistent notification with Pause/Resume/Stop controls, AlarmManager schedules, and Android 14–16 OS background restriction handling with zero raw audio storage ([FinanceVoiceForegroundService.kt](file:///c:/FinanceOS%20final/FinanceOS/android/app/src/main/java/com/personal/financeos/FinanceVoiceForegroundService.kt)).
- **Secure Google Gemini Financial Copilot**: Authenticated Supabase Edge Function proxy ([gemini-copilot/index.ts](file:///c:/FinanceOS%20final/FinanceOS/supabase/functions/gemini-copilot/index.ts)) with rate limiting, data minimization, structured JSON outputs, Natural Language Transaction Search, anomaly/recurring intelligence, and deterministic offline fallback ([geminiService.ts](file:///c:/FinanceOS%20final/FinanceOS/lib/geminiService.ts)).
- **Voice + SMS Reconciliation**: Time-window + amount + merchant matching to prevent duplicate deductions ([voiceSmsReconciler.ts](file:///c:/FinanceOS%20final/FinanceOS/lib/voiceSmsReconciler.ts)).
- **Database, Sync & Security Hardening**: Owner-scoped RLS schema migration ([20261207000001_financeos_v2_upgrade.sql](file:///c:/FinanceOS%20final/FinanceOS/supabase/migrations/20261207000001_financeos_v2_upgrade.sql)), encrypted offline sync queue ([syncQueue.ts](file:///c:/FinanceOS%20final/FinanceOS/lib/syncQueue.ts)), salted SHA-256 fallback PIN lock ([pinLock.ts](file:///c:/FinanceOS%20final/FinanceOS/lib/pinLock.ts)), and two-step account deletion.

## Verification & Release Commands

```bash
npm install
npm run release:gate     # release:audit + manifest:check + typecheck + 52 Jest suites + lint + expo-doctor
npm run package:apk      # Assembles & signs FinanceOS-release.apk (v2/v3 verified)
adb install -r FinanceOS-release.apk
```

## Backend Deployment Notes (Supabase)

Never place `GEMINI_API_KEY` or `SUPABASE_SERVICE_ROLE_KEY` in client code or `EXPO_PUBLIC_*` env vars. Deploy schema & functions to your Supabase project (`amrdtpeawuyrkvgorvfo`):

```bash
supabase link --project-ref amrdtpeawuyrkvgorvfo
supabase db push
supabase secrets set GEMINI_API_KEY="<your-gemini-api-key>"
supabase functions deploy gemini-copilot
supabase functions deploy delete-account
```

## Audit & Test Documentation

- [FINANCEOS_AUDIT.md](file:///c:/FinanceOS%20final/FinanceOS/FINANCEOS_AUDIT.md)
- [FINANCEOS_ARCHITECTURE.md](file:///c:/FinanceOS%20final/FinanceOS/FINANCEOS_ARCHITECTURE.md)
- [FINANCEOS_BUGS.md](file:///c:/FinanceOS%20final/FinanceOS/FINANCEOS_BUGS.md)
- [FINANCEOS_IMPLEMENTATION_PLAN.md](file:///c:/FinanceOS%20final/FinanceOS/FINANCEOS_IMPLEMENTATION_PLAN.md)
- [FINANCEOS_SECURITY_AUDIT.md](file:///c:/FinanceOS%20final/FinanceOS/FINANCEOS_SECURITY_AUDIT.md)
- [FINANCEOS_TEST_REPORT.md](file:///c:/FinanceOS%20final/FinanceOS/FINANCEOS_TEST_REPORT.md)
