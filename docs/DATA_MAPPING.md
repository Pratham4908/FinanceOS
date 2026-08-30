# Data mapping audit

Cloud rows may use snake_case while the local Finance OS store uses camelCase.

Required normalization:
- account_id -> accountId
- transaction_date -> date
- description -> note
- payment_method -> paymentMethod
- external_id -> externalId
- last_synced_at -> lastSyncedAt
- next_run -> nextRun

This mapping must remain explicit. Do not spread raw provider/database rows directly into the local store.
