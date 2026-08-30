# Phase 6 — Sync, budgets, debt, investments

Implemented:
- Local/cloud transaction reconciliation engine
- Fingerprint-based duplicate detection
- Account reconciliation
- Budget model + spending status
- Budget creation/deletion UI
- Liability payment flow
- Investment holding model
- Portfolio value and P/L calculations
- Investment holding UI
- Historical net-worth snapshot model
- Expanded Supabase schema + RLS for budgets, snapshots and holdings
- Reconciliation screen
- Expanded More navigation

Important:
- Bank/UPI sync is intentionally abstracted behind a connector boundary. Do not collect banking passwords, UPI PINs, OTPs or CVVs.
- Real financial data connections require an approved consent-based provider and production credentials.

Next:
- Provider adapter for India's consent-based financial data ecosystem
- Secure session guard and biometric app lock
- Recurring transaction engine
- Net-worth history chart and monthly reports
- Import/export (CSV/JSON)
- Notifications and anomaly detection
- Investment transaction ledger + XIRR
- Production cloud merge review UI
