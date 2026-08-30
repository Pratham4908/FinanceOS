# Finance OS Production Release Checklist

## Authentication
- [ ] Email verification enabled
- [ ] Password reset tested
- [ ] Session expiry/refresh tested
- [ ] Sign-out clears local sensitive session state
- [ ] Biometric lock tested on supported devices

## Database
- [ ] Supabase RLS enabled on every user-owned table
- [ ] Cross-user read/write tests pass
- [ ] Indexes applied
- [ ] Backups configured
- [ ] Provider secrets are NOT in client code or database rows readable by the client

## Financial connections
- [ ] Approved consent-based provider selected
- [ ] Consent/revocation UX reviewed
- [ ] Provider webhook/callback validation implemented server-side
- [ ] External IDs and duplicate handling tested
- [ ] Disconnect/revoke flow tested

## Data integrity
- [ ] Import/export tested
- [ ] Reconciliation conflict review tested
- [ ] Recurring transactions tested across month/year boundaries
- [ ] Net-worth snapshots tested
- [ ] Investment ledger tested for buy/sell/dividend/fee

## App quality
- [ ] TypeScript passes
- [ ] Unit tests pass
- [ ] Offline states tested
- [ ] Loading/error states tested
- [ ] Accessibility labels reviewed
- [ ] Android production build tested
- [ ] iOS production build tested

## Privacy
- [ ] No bank passwords
- [ ] No UPI PINs
- [ ] No OTPs
- [ ] No CVVs
- [ ] Analytics disabled/minimized unless explicitly needed
- [ ] Export warnings visible
