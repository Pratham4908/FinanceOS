# Dependency matrix — Phase 24

The package manifest now explicitly declares the runtime libraries used by the source tree and the development tools required for validation.

Before installation:
1. Use a supported Node LTS release.
2. Run `npm install` once to generate `package-lock.json`.
3. Review the lockfile.
4. CI uses `npm ci`.
5. Run `npx expo-doctor` and resolve SDK compatibility warnings.
6. Do not manually upgrade Expo/React Native packages independently; use Expo's SDK-compatible versions.

The exact versions should be reconciled with the Expo SDK selected by the existing project manifest before production release.
