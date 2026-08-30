# Finance OS production smoke test

## Authentication
1. Create a fresh account.
2. Verify email.
3. Sign in.
4. Sign out.
5. Sign back in.
6. Reset password.
7. Confirm another user's records are never visible.

## Local finance
1. Create account.
2. Add income.
3. Add expense.
4. Transfer between accounts.
5. Add asset and liability.
6. Create budget and goal.
7. Add investment event.
8. Confirm net worth updates.

## Data
1. Export JSON.
2. Export CSV.
3. Import the CSV.
4. Import the JSON into a clean test account/environment.
5. Confirm duplicates are not multiplied.

## Offline
1. Disable network.
2. Create/edit a transaction.
3. Confirm local data remains available.
4. Re-enable network.
5. Process Sync Queue.
6. Confirm the cloud record appears once.

## Realtime
1. Sign into the same test account on two devices.
2. Change an account/transaction on device A.
3. Confirm device B receives the permitted update.
4. Confirm another account cannot receive it.

## Security
- Confirm no passwords, UPI PINs, OTPs, CVVs or provider tokens appear in logs.
- Confirm exports are treated as sensitive.
