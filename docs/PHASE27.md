# Phase 27 — Type-safety and runtime resilience

Implemented:
- Static TypeScript-risk scan
- Typed application-level error boundary
- Shared unknown-error normalization helper
- Error-handling tests
- Runtime recovery path that does not intentionally clear local financial state

Important:
- The static scan is heuristic and does not replace `tsc`.
- Once dependencies are installed, `npm run typecheck` remains the authoritative compiler check.
- The error boundary is a recovery UI, not a substitute for fixing the underlying exception.
