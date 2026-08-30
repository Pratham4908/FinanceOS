# Phase 17 — Release candidate integration

Implemented:
- Deterministic version/timestamp conflict resolution
- Merge engine that reports conflicts
- Consent/revocation state machine
- Financial Connections UI
- Provider adapter contract for secure backend implementation
- Server-side stale-version enforcement foundation
- Device QA checklist
- Expanded production navigation

Critical production notes:
- A real financial-data provider has NOT been fabricated. The adapter contract is ready for a provider selected by the owner.
- Provider OAuth/consent, token exchange and revocation must happen in the secure backend.
- The exact Supabase schema must be migrated and verified before enabling triggers/policies.
- Device QA must be performed on real Android/iOS hardware.

At this point, feature development should stop. The next work should be environment-specific release engineering.
