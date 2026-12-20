# Finance OS Release Procedure

## 1. Local
```bash
npm ci
npm run release:audit
npm run typecheck
npm test -- --runInBand
npm run lint
npm run doctor
```

## 2. Staging Supabase
- Run `supabase/verification.sql`.
- Compare with `supabase/schema-contract.md`.
- Test RLS using two separate accounts.
- Test stale version writes.
- Test duplicate transaction ingestion.

## 3. Device QA
- Follow `docs/SMOKE_TEST.md`.
- Test offline -> online transition.
- Test realtime on two devices.
- Test biometric lock.
- Test import/export.

## 4. Build
```bash
npm run release:gate
npm run build
npm run package:apk
```

## 5. Production
Only after all blockers are cleared:
```bash
npm run build:production
```
Then complete store/signing/release metadata.
