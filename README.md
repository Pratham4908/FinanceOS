# Finance OS — Phase 29

Final environment handoff and real financial-provider readiness.

Current environment limitation:
- Full npm installation did not complete within the available execution window.

In the real development environment run:

```bash
npm install
npx expo install --check
npm run release:gate
npm run prebuild
npm run build:preview
```

For the real financial provider, configure server-only secrets using the contract in `supabase/provider-config.md`.

Never put provider secrets in `EXPO_PUBLIC_*`.
Never collect or store bank passwords, UPI PINs, OTPs or CVVs.
