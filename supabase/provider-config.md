# Financial provider configuration contract

Finance OS should connect to a legitimate consent-based financial-data provider.

Required backend configuration:
- PROVIDER_CLIENT_ID
- PROVIDER_CLIENT_SECRET
- PROVIDER_BASE_URL
- PROVIDER_REDIRECT_URI
- PROVIDER_ENVIRONMENT

Rules:
- These values belong only in the server/Edge Function environment.
- Never put client secrets in EXPO_PUBLIC_* variables.
- Never store bank passwords, UPI PINs, OTPs or CVVs.
- Never expose provider access/refresh tokens to the mobile client.
- Every connection must support consent state and revocation.
- Imported transactions must retain provider + connection + external ID metadata for idempotency.

The provider itself must be selected and its current API/compliance requirements verified before implementation.
