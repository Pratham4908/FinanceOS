# Phase 20 — Pre-release validation automation

Implemented:
- Dependency-independent release audit script
- Release audit package script
- Stronger CI command that includes the release audit
- Financial invariant tests
- Runtime Diagnostics screen
- Pre-release blocker policy

Release blockers:
1. Release audit findings
2. TypeScript errors
3. Jest failures
4. ESLint errors
5. Expo Doctor blockers
6. Supabase schema/RLS mismatch
7. Cross-account data leakage
8. Unresolved sync queue during a connected release test
9. Android/iOS build failures
10. Security findings involving provider credentials or authentication

This phase intentionally avoids claiming that these checks pass. The real environment must execute them.
