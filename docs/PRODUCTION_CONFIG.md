# Production Configuration

## Mobile
- Configure app identifier/package name.
- Configure secure app signing.
- Configure Android/iOS permissions only when required.
- Configure biometric usage text.
- Configure background task capabilities per platform.
- Do not ship provider secrets in the app.

## Supabase
- Set production URL and anon key in environment configuration.
- Enable email verification and secure password reset.
- Review RLS on every user-owned table.
- Configure database backups.
- Add provider secrets only to server/Edge Function secrets.

## Financial provider
- Select an approved consent-based provider.
- Implement OAuth/consent server-side.
- Validate callback state.
- Encrypt or securely store provider tokens.
- Support revocation/disconnect.
- Map external transaction IDs for idempotency.
- Never request bank passwords, UPI PINs, OTPs or CVVs.

## Observability
- Avoid logging transaction amounts/merchant details in production logs.
- Use generic error messages client-side.
- Track only non-sensitive operational events where necessary.
