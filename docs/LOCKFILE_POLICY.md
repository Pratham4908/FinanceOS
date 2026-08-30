# Lockfile policy

The production repository should commit one npm `package-lock.json`.

Release CI must use:

```bash
npm ci
```

Do not release from a repository without a lockfile. Generate it once after dependencies are finalized, review it, commit it, and let CI install from the lockfile.
