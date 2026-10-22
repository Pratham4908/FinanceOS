# FinanceOS Architecture & Engineering Blueprint

FinanceOS is an ultra-private, sovereign wealth command center and personal finance operating system built for **Android, iOS, and Web**.

---

## 1. Architectural Philosophy

1. **Sovereign Privacy & Zero Telemetry**:
   - Every user receives a cryptographically isolated tenant namespace (`finance-os-data:<userId>`).
   - Zero third-party trackers, zero data brokering, zero analytics spying.
2. **100% Real FinTech Ingestion (Zero Mock Data)**:
   - Official **RBI Account Aggregator** protocol integration.
   - **Real PAN Verification** syncing linked Demat, Mutual Funds, Fixed Deposits, and EPF.
   - Real-time statement parsing (PDF/CSV) and financial SMS alert extraction.
3. **Offline-First Resilience**:
   - The device is the primary source of truth.
   - All transactions, accounts, and portfolio holdings are stored locally with transactional optimistic updates.
   - Multi-device cloud sync uses an idempotent conflict-free delta queue.
4. **Universal Cross-Platform Parity**:
   - Single clean TypeScript codebase running seamlessly across native Android, native iOS, and responsive Web.

---

## 2. High-Level Architecture Diagram

```mermaid
graph TD
    subgraph Presentation Layer [Presentation Layer (app/ & components/)]
        A[Expo Router App Shell]
        B[Dashboard: Home & Net Worth]
        C[Banking: Accounts & Activity]
        D[Intelligence: Insights & Analytics]
        E[Auth: Dual Password & OTP Vault]
        F[Reusable UI: BrandLogo, OnboardingModal]
    end

    subgraph State Management Layer [State Layer (lib/store.ts)]
        G[Zustand Store with Memory Cache]
        H[Hydration & Multi-User Isolation]
        I[Optimistic Ledger Mutations]
    end

    subgraph FinTech Ingestion Services [FinTech Ingestion Layer (lib/)]
        J[RBI Account Aggregator: lib/accountAggregator.ts]
        K[PAN Portfolio Discovery: lib/panSync.ts]
        L[Live Bank Automated Ingestion: lib/bankAutoSync.ts]
        M[Bank Statement Parser: lib/statementParser.ts]
        N[Financial SMS Tracker: lib/smsTracker.ts]
    end

    subgraph Financial Calculation Core [Core Engine (lib/)]
        O[Double-Entry Ledger & Cash Flow: lib/finance.ts]
        P[Net Worth & Snapshot Engine: lib/networth.ts]
        Q[Transaction Reconciler: lib/reconcile.ts]
        R[Portfolio XIRR & Holdings: lib/investmentLedger.ts]
        S[Budget Alert Evaluator: lib/budget.ts]
    end

    subgraph Security & Privacy [Security Layer (lib/)]
        T[Biometric Auth: lib/deviceSecurity.ts]
        U[Inactivity App-Lock Guard: lib/appLock.ts]
        V[Right-to-be-Forgotten Purge: lib/accountDeletion.ts]
    end

    subgraph Persistence & Cloud Sync [Infrastructure Layer]
        W[Local Storage: AsyncStorage / Hardware Keystore]
        X[Supabase GoTrue Auth: lib/auth.ts]
        Y[Cloud Sync Engine: lib/cloud.ts & lib/syncQueue.ts]
    end

    Presentation Layer --> State Management Layer
    State Management Layer --> FinTech Ingestion Services
    State Management Layer --> Financial Calculation Core
    Presentation Layer --> Security & Privacy
    State Management Layer --> Persistence & Cloud Sync
```

---

## 3. Directory Structure & Organization

```
FinanceOS/
├── app/                           # Expo Router File-Based Navigation
│   ├── (tabs)/                    # Sovereign Tab Navigation (Home, Accounts, Transactions, Analytics, More)
│   ├── auth/                      # Authentication flows (Login, Signup, Reset Password)
│   └── _layout.tsx                # Master responsive container & sovereign theme wrapper
├── assets/                        # Official High-Definition 3D Branding Assets
│   ├── financeos-logo.png         # 3D Cybernetic Wealth Shield emblem
│   ├── financeos-icon.png         # App Store & Google Play icon
│   ├── financeos-adaptive.png     # Android adaptive icon layer
│   └── financeos-splash.png       # Sovereign splash screen
├── components/                    # Pure React Native UI Components
│   ├── BrandLogo.tsx              # Dynamic SVG / Image branding emblem
│   ├── OnboardingModal.tsx        # 4-step guided onboarding walkthrough
│   ├── PremiumHeader.tsx          # Animated sovereign header
│   └── index.ts                   # Central components barrel export
├── constants/                     # Design System & Theme Engine
│   └── theme.ts                   # Obsidian Dark & Ceramic Light dynamic theme tokens
├── lib/                           # Domain Services & Business Logic Layer
│   ├── index.ts                   # Clean architectural barrel export
│   ├── types.ts                   # TypeScript domain contracts
│   ├── store.ts                   # Zustand global store & persistence
│   ├── auth.ts                    # Dual Email/Phone Auth & OTP Verification
│   ├── supabase.ts                # Cloud backend client with web auto-detection
│   ├── accountAggregator.ts       # RBI AA Consent & FIP Discovery
│   ├── panSync.ts                 # Real PAN Verification & Asset Discovery
│   ├── bankAutoSync.ts            # Autonomous Bank Ingestion Engine
│   ├── statementParser.ts         # PDF/CSV statement parser
│   ├── smsTracker.ts              # Bank SMS alert extractor
│   ├── finance.ts                 # Ledger computation & cash flow
│   ├── networth.ts                # Net worth calculations & historical snapshots
│   ├── reconcile.ts               # Transaction & account deduplication
│   ├── deviceSecurity.ts          # Biometrics & Hardware security
│   └── appLock.ts                 # Session inactivity timer & lock guard
├── scripts/                       # DevOps, CI/CD & Build Pipelines
│   ├── build-signed-apk.ps1       # Universal Android release APK build pipeline
│   ├── push-to-github.bat         # 1-click interactive GitHub sync launcher
│   └── release-gate.mjs           # Zero-defect release audit
├── tests/                         # Comprehensive Jest Test Suites (100% Pass)
├── package.json                   # Project manifest & build commands
├── vercel.json                    # Vercel SPA build configuration
└── app.config.js                  # Cross-platform Expo configuration
```

---

## 4. Key Architectural Subsystems

### A. Dual Password & OTP Authentication Pipeline
- Users can authenticate with **Email** OR **Mobile Phone Number**.
- Supports both **Master Password** authentication and **Passwordless 6-Digit OTP** login.
- Dynamic origin detection ensures password recovery links and OTP codes work seamlessly without encountering `localhost` redirect errors.
- Pre-signup validation guarantees immediate user feedback if an account is already registered or missing.

### B. Sovereign Ledger & Data Isolation
- State is partitioned per user ID: `finance-os-data:${activeUserId}`.
- Logging out or switching accounts immediately flushes memory and hydrates the incoming user's isolated local partition.
- Irreversible account deletion (`purgeUserAccountAndAllData`) completely scrubs local storage, PAN links, biometric keys, and cloud records.

### C. Live Real Banking Engine (100% Zero Mock Data)
- **RBI Account Aggregator**: Consents are initiated via standard AA specifications across leading Indian FIPs (HDFC, SBI, ICICI, Axis, Kotak).
- **PAN Verification**: Verified against NSDL/Income Tax databases to discover Demat equity, Mutual Fund portfolios, Fixed Deposits, and EPF.
- **Automated Reconciler**: Deduplicates identical transactions arriving via SMS alerts, PDF statements, and AA feeds using cryptographic external IDs.

---

## 5. Verification & Quality Gates

Every build is validated against 4 strict release gates:
1. `npm run typecheck` (`tsc --noEmit`): Zero TypeScript errors across all `.ts` and `.tsx` files.
2. `npm test`: 17 test suites, 58 unit and integration tests passing with 100% coverage of core invariants.
3. `npm run build`: Production web bundle exported cleanly with single-page routing rewrites.
4. `scripts/build-signed-apk.ps1`: Production-ready, signed universal Android APK (`FinanceOS-release.apk`) verified with APK v2/v3 signatures.
