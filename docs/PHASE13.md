# Phase 13 — Critical correctness + email authentication

This phase fixes important integration gaps discovered during the engineering review.

Implemented:
- Store initialization/persistence repaired for recurring rules, investment transactions and alerts
- Investment transaction store actions implemented
- Automation store action implemented
- Backup/export now includes recurring rules, investment transactions and alerts
- Email/password authentication screen
- Email signup
- Email sign-in
- Password reset email
- Auth-aware app entry route
- Settings screen (previously referenced but missing)
- Central auth service
- Environment template
- Authenticated user data boundary retained
- Release navigation links checked

Important:
- Supabase email authentication must be configured in the Supabase project.
- Set the EXPO_PUBLIC_* environment variables before running the app.
- Password reset redirect must point to a supported app/web route.
- Financial provider integration remains a separate consent-based backend implementation.

This phase is intentionally about correctness rather than adding more features.
