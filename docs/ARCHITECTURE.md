# FinanceOS System Architecture

FinanceOS is a local-first, cross-platform Personal Finance Operating System for **Android, iOS, and Web** built on Expo SDK 53 / React Native 0.79 / Supabase.

---

## 1. Core Architectural Principles

1. **Local-First Encrypted Persistence**:
   - All financial records, sync queues, SMS sender rules, voice schedules, and PIN hashes reside on-device inside AES/HMAC authenticated envelopes ([secureLedgerStorage.ts](file:///c:/FinanceOS%20final/FinanceOS/lib/secureLedgerStorage.ts)).
   - Keys and preferences are strictly tenant-scoped per active user ID (`finance-os-data:<userId>`, [privateStorage.ts](file:///c:/FinanceOS%20final/FinanceOS/lib/privateStorage.ts)).
2. **Deterministic Financial Truth + Privacy-Minimized Wealth Advisor**:
   - All core KPIs (Net Worth, Monthly Cash Flow, Budget Rollover & Savings Sweep, Portfolio Weighted Cost & XIRR, Bill Splits, FD Maturity) compute offline with 2-decimal precision (`round2`).
   - **Wealth Advisor** ([advisorService.ts](file:///c:/FinanceOS%20final/FinanceOS/lib/advisorService.ts)) strips account numbers, phone numbers, and raw SMS text before calling the Interactions API (`x-goog-api-key` + `x-goog-user-project`) on native/local clients or [api/advisor.ts](file:///c:/FinanceOS%20final/FinanceOS/api/advisor.ts) on Vercel Web, falling back transparently to [copilotEngine.ts](file:///c:/FinanceOS%20final/FinanceOS/lib/copilotEngine.ts).
3. **Offline-Resilient Cloud Synchronization**:
   - Mutations apply optimistically to Zustand state, persist locally, and synchronize via an ordered offline queue ([syncQueue.ts](file:///c:/FinanceOS%20final/FinanceOS/lib/syncQueue.ts), [syncEngine.ts](file:///c:/FinanceOS%20final/FinanceOS/lib/syncEngine.ts)).
   - Reconcilers ([reconcile.ts](file:///c:/FinanceOS%20final/FinanceOS/lib/reconcile.ts)) propagate soft-delete tombstones, remap cloud UUIDs to local IDs, and detect version conflicts (`SQLSTATE 40001`).

---

## 2. Layered Module Map

```mermaid
graph TD
    subgraph UI ["Presentation Layer (app/ & components/)"]
        A[Expo Router App Shell & Deep-Link Guard]
        B[Tabs: Home, Activity, Wealth Advisor, More]
        C[Planning: Budgets, Goals, Calendar, Recurring, FDs, Savings]
        D[Ingestion UI: SMS Tracker, Voice Modal, Receipt Modal]
    end

    subgraph State ["State Layer (lib/store.ts + lib/storeModules/)"]
        E[useFinanceStore Zustand Store]
        F[types.ts / demoData.ts / persistence.ts]
    end

    subgraph Domain ["Domain & Analytics (lib/domain/index.ts)"]
        G[Ledger Math & Reports: finance.ts, budget.ts, networth.ts, reports.ts, xirr.ts]
        H[Investments & FDs: investmentLedger.ts, fixedDeposits.ts]
        I[Wealth Advisor: advisorConfig.ts, advisorService.ts, copilotEngine.ts]
        J[Ingestion: smsTracker.ts, smsAutoSync.ts, voiceParser.ts, voiceCommands.ts]
    end

    subgraph SecuritySync ["Security, Sync & Storage (lib/)"]
        K[secureLedgerStorage.ts, privateStorage.ts, pinLock.ts, auth.ts]
        L[cloud.ts, sync.ts, syncEngine.ts, syncQueue.ts, reconcile.ts, realtime.ts]
    end

    subgraph PlatformBackend ["Native Android & Backend"]
        M[Kotlin Modules: NotificationListener, SmsReceiver, ContinuousVoice, ForegroundService]
        N[Supabase RLS + Migrations + delete-account / financial-provider]
        O[Vercel Serverless Route: api/advisor.ts]
    end

    UI --> State
    UI --> Domain
    State --> Domain
    State --> SecuritySync
    I --> O
    J --> M
    SecuritySync --> N
```

---

## 3. Repository Directory Structure

```text
FinanceOS/
├── api/                     # Vercel Web API serverless routes (advisor.ts)
├── android/                 # Kotlin native Android project & Gradle config
├── app/                     # Expo Router screens (tabs, auth, planning, settings)
│   ├── (tabs)/              # Bottom-tab routes (home, transactions, ai, accounts, more...)
│   └── auth/                # Sign in, sign up, forgot/reset password
├── assets/                  # App logos, icons, splash images
├── components/              # Shared React Native UI components & modals (index.ts barrel)
├── constants/               # Dynamic theme palettes, ambient moods, app icon variants
├── docs/                    # Architecture, security review, smoke test & release runbooks
├── lib/                     # Core application logic & canonical domain layer (lib/domain/)
│   ├── domain/              # Unified domain barrel export
│   └── storeModules/        # Decomposed store types, demo seeds, and storage helpers
├── scripts/                 # Release gate, route audit, compat audit & APK signing scripts
├── supabase/                # Migrations, SQL triggers/contracts & Edge Functions
└── tests/                   # 56+ Jest regression, engine, security, sync & UI unit suites
```
