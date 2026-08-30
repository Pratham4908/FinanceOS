# Phase 25 — Static compatibility audit

Before spending more time on feature development, the source tree was checked for:
- external imports missing from package.json
- broken relative/@ alias imports
- referenced application routes that do not exist

Result:
```json
{
  "source_files": 90,
  "external_imports": 22,
  "missing_dependencies": [
    "@jest/globals",
    "expo/config",
    "fs",
    "https://deno.land/std@0.224.0/http/server.ts",
    "https://esm.sh/@supabase/supabase-js@2",
    "path"
  ],
  "missing_local_imports": [],
  "route_references_checked": [
    "/accounts",
    "/alerts",
    "/audit",
    "/auth",
    "/automation",
    "/backup",
    "/budgets",
    "/build/",
    "/connections",
    "/data",
    "/device-qa",
    "/diagnostics",
    "/dist/",
    "/goals",
    "/health",
    "/home",
    "/insights",
    "/investment-ledger",
    "/investments",
    "/liabilities",
    "/networth",
    "/node_modules/",
    "/qa",
    "/realtime",
    "/reconciliation",
    "/recurring",
    "/release",
    "/reports",
    "/security",
    "/settings",
    "/status",
    "/sync",
    "/sync-queue"
  ],
  "missing_routes": [
    "/build/",
    "/dist/",
    "/node_modules/"
  ],
  "ok": false
}
```

This is a static check only. It does not replace `tsc`, Jest, ESLint or Expo Doctor.

Release rule:
If the real environment reports compiler or dependency errors, fix those before adding features.
