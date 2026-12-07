# FinanceOS user guide

This guide describes the controls and workflows currently in the app. FinanceOS records information you enter; it does not log in to your bank, initiate bank transfers, verify bank balances, or provide verified tax or investment advice.

## 1. First launch and navigation

### First-run setup and tour

On the first Android launch, a message-capture setup screen appears before the guide. It explains new SMS capture and banking-app notification access, then offers one setup action. When automatic import is on, clear matches for a safe account are added to Activity; ambiguous alerts stay for review. Android still shows its own SMS approval and notification-access Settings screens; notification access must be switched on by you. **Set up later** keeps the app usable without message capture. No location, contacts, microphone, or media permission is needed by this app. Internet and vibration access are granted by Android without a runtime prompt.

After setup, the guided tour walks through 27 common buttons and finance pages. Each step names the control, explains what it changes, and points to where it is; FinanceOS opens the relevant screen behind the guide as you move through the steps. Use **Continue** and **Back** to move through it, **Skip** to close it, and **Start exploring** on the last step to finish. The guide does not create or change financial records. To replay it, open **Settings** from the person icon on Home and choose **Replay the app tour** under **Getting started**.

### Main navigation

- **Home**: account balances, budget progress, upcoming recurring payments, and recent activity.
- **Activity**: transaction ledger, search and filters, transaction details, and transaction corrections.
- **Raised + button / Quick Action**: choose Expense, Income, Transfer, SMS import, or Money Coach.
- **Budgets**: monthly category limits and the unused-budget rule for each category.
- **Goals**: savings targets and recorded progress.
- **Grid button in the Home header — More**: accounts, data and backups, Savings, deposits, investing, reporting, planning, security, and preferences. The Home icon in More returns to the dashboard.
- **Person button in the Home header — Settings**: app tour, appearance, automatic message import, cloud sync, privacy, and sign out.

Use the eye button on Home to quickly hide or show its displayed amounts and account balances. The global mask also applies to account balances on Accounts and analytics; each account can be masked on its own. Pull down on supported lists to refresh them. On Home, swipe down to refresh the dashboard.

## 2. Home dashboard

- **Net worth and account cards** summarize the account, asset, and liability records saved in FinanceOS. Add an account from an empty account card or from **More → Accounts & Banks**.
- **Budget progress** shows spending recorded against budgets. **Manage budgets** opens the budget list.
- Home shows up to three recurring payments due in the next seven days. **View All** opens the full payment schedule. The dashboard shows the latest three transactions; **View All** opens the complete Activity ledger.
- **Money Coach** gives on-device calculations from the accounts and transactions saved in the app. It does not contact a generative-AI provider or your bank. It answers spending, category, budget, savings-rate, purchase comparison, bills, goals, debt, investment, and net-worth questions. Missing or stale entries make its summaries incomplete; it does not promise that a purchase is affordable or predict investment returns. If an expense description looks like a move between your own accounts, it asks you to review the transaction type in Activity; it never changes that record automatically.
- To change colors or time-based appearance, open **Settings → Appearance**. This changes the app’s look, not financial data.

## 3. Recording and reviewing transactions

### Add a transaction

Tap the raised **+** button and choose **Expense** or **Income**. Enter a positive amount, category, payment method, and account, then save. Payment method and account are separate: for UPI, FinanceOS suggests a bank account (or a wallet if no bank account is saved). Check **Paid from account** before saving; that named account's balance changes. Cash and card methods likewise offer compatible account types. Choose **Transfer** to record money moving between two of your FinanceOS accounts; the transfer changes their recorded balances but is not sent to a bank. The Activity screen also has an add button.

Use the type/category choices that match the real transaction. Correcting a category or account later changes the app’s reports and balance records.

### Activity list

- Search descriptions, categories, payment methods, notes, amounts, account names/institutions, transaction IDs, and references.
- Use **All Activity**, **Debits**, **Credits**, **UPI**, or **Cards** to narrow the list.
- Open **Filter** for a time range and category. **Clear all** removes the current search and filters.
- Tap a transaction to inspect its details. **Edit Transaction** lets you change its amount, description, category, date, note, payment method, and account; for a transfer, choose both accounts. The app checks the date, amount, account compatibility, and transfer endpoints before saving. The original transaction type is preserved so the balance is corrected safely. Edit investment or loan-linked records in their dedicated sections. Deletion asks for confirmation.
- On supported rows, swipe right to duplicate a transaction or swipe left for transaction actions. Review the duplicate before saving it.
- The summary shows income, expenses, and the number of matching entries for the current list.
- The clipboard and message buttons at the top open the available message-import actions. Review the parsed merchant, amount, account, and date before saving.

## 4. Accounts, budgets, and Savings

### Accounts and banks

Open **More → Accounts & Banks**. Add a local record with its display name, institution/type, and opening/current balance. Tap **Hide balance** on an account card to mask just that account on Accounts and Home; the global eye on Home masks every balance. Update account records when your real balance changes. These records are not verified or refreshed by a bank connection.

If you delete an account that has saved transactions, FinanceOS offers **Archive account**. This removes it from active balances and account choices while keeping its history. Use the **Archived** filter and **Restore account** to bring it back. Accounts used by an active recurring rule or Savings automation must be unlinked there first. An account with no saved history can be deleted normally.

Provider Connections was removed because no supported bank-data provider or server connection was configured in this build. Manage accounts manually or import records from statements. Supabase is separate: it backs up FinanceOS records when the app environment has been configured for it.

### Budgets

Open **Budgets → Create budget**, choose a category, enter the monthly limit, and choose what to do with the unused amount:

1. **Carry Forward** keeps the unused allocation in the budget for later periods.
2. **Transfer to Savings** directs eligible unused budget toward the Savings account you configure in Savings.

Edit a budget to change its amount/category or unused-budget choice. Delete a budget only if you no longer want it tracked. Review its spent and remaining values against transactions recorded in the ledger.

### Savings and month-end transfers

Open **More → Savings & Wealth Vault**. The page shows the recorded Savings accounts and rollover totals. To set up an automatic sweep, choose a separate **Funding Account** and **Savings Account**, then save that setup. You need an eligible non-Savings account with an available recorded balance and a Savings destination; if either is missing, add or reclassify an account first.

Only budgets set to **Transfer to Savings** contribute to the sweep. **Carry Forward** amounts are excluded. FinanceOS attempts the internal ledger transfer at month end; Android can delay background work, and the app may catch up the next time it runs. The transfer is capped by the funding account’s recorded available balance and is protected against duplicate processing for the same month. It does **not** move money at your bank.

Use **Deposit** or **Withdraw** for a manual internal transfer. Use the month-end action to run an eligible sweep early after reviewing the amount and confirmation. Review the sweep history and current category surplus below the setup card.

## 5. Fixed deposits, goals, and scheduled payments

### Fixed deposits (FDs)

Open **More → Fixed Deposits (FDs)** and choose **Add Fixed Deposit**. Enter the institution, principal, annual interest rate, start date, maturity date, and the maturity amount shown by the institution. Dates use `YYYY-MM-DD`. You can also add an optional certificate/account number and notes/nominee, select compounding and interest payout frequency, and record the periodic payout amount when interest is paid monthly or quarterly.

The tax-saver and planned-renewal switches are notes only. FinanceOS does not verify tax eligibility or instruct the bank to renew. Edit a record to correct details; delete asks for confirmation. After the maturity date, use the maturity payout action to record the stated payout as income in a selected bank, cash, or wallet account. FinanceOS does not calculate early-withdrawal penalties or confirm the actual bank payout. Verify all FD terms with your institution.

### Goals

Open **Goals** and create a goal with a name, target amount, current saved amount, and optional deadline. Tap a goal’s **Add money** or **Remove money** action to update recorded progress; this only updates the goal in FinanceOS and does not move funds. Edit or delete a goal from its card; deletion requires confirmation. Progress and suggested monthly saving are planning aids based on the values you enter.

### Recurring payments, calendar, and background processing

- **Recurring Subscriptions**: add a name, positive amount, category, income/expense type, account, frequency, and optional merchant. Keep the rule active to let local automation process it; pause it by turning it off. Edit or delete rules from their controls.
- **Upcoming payments**: see the next dates calculated from active recurring rules.
- **Calendar & due dates**: browse the month and inspect recorded transactions, recurring dates, goals, investment activity, and local alerts.
- Background processing may record due recurring rules, create a net-worth snapshot, and refresh local alerts. Android may delay this work. A recurring rule is an entry in FinanceOS; it does not authorize a real bank debit or payment.
- **Alerts**: review reminders generated from records in the app. Pull down to refresh. Tap an alert to mark it read.

## 6. Assets, liabilities, investments, and reports

- **Assets**: record items such as property, vehicles, or gold with their saved purchase/current values. Edit values when you have updated information; delete after confirmation. The app does not obtain live valuations.
- **Liabilities**: record a loan or debt with its original and outstanding amount. Edit the record as you repay it. The repayment action records the change in the app; it does not pay the lender.
- **Investments & Demat**: add a holding with symbol, name, quantity, average purchase cost, and current market price. FinanceOS calculates the displayed value and profit/loss from those entered values; it does not fetch live prices. Long-press a holding to delete it after confirmation.
- **Investment activity**: from the Investments page choose **Investment activity**. Record buys, sells, dividends, or fees against a holding with quantity, price, fees, and an optional note. Edit/delete saved activity as needed. Verify imported or manually entered values against your broker statement.
- **Wealth analytics**: review recorded cash flow, savings rate, and spending categories. Tap its category chart action to return to Activity.
- **Reports**: use the month arrows to compare income, expenses, and savings for past/current months. Future months are not selectable.
- **Insights**: review locally generated patterns and warnings based on saved transactions. These are indicators, not professional financial advice.
- **Net worth**: review the combined values saved for accounts, assets, and liabilities. The result is only as current as your own records.

## 7. Message and notification import

### Manual message parsing

Automatic import starts **off**. Turn it on or off in **Settings → Automatic Message Import** or directly on **More → SMS Parser**. Android SMS receive and notification capture are separate permissions; disabling automatic import stops ledger writes but leaves those permissions and the review queue unchanged. FinanceOS first uses an account ending or known bank that matches a saved account. **No fallback · Review unmatched** is the default; choose an account only if you want unmatched messages assigned there.

Only clearly completed transaction messages are eligible for automatic import. Requests, due reminders, failed or pending payments, OTPs, and promotional/referral alerts are never posted to the ledger. Some finance-related failed, pending, or due alerts can remain in the review queue. If the account is ambiguous or does not match, the message stays in **More → SMS Parser**. Manual imports also require a deliberate account choice when the message does not identify one—even if there is only one account—so it cannot silently post to Cash or another unintended account. Check the displayed account, amount, type, merchant, and date before **Save to Ledger** or **Import All**.

### Optional Android notification capture

On Android, FinanceOS listens for new incoming SMS messages and finance-related notifications, including events that may need review. Android's notification permission allows it to inspect incoming notifications so it can filter them; retained message text is encrypted in a local queue. Tap **Sync notifications** to refresh captured alerts and, when automatic import is on, process clearly completed transactions with an unambiguous account. Older queued alerts may still appear for review after an app update. FinanceOS does not read your old SMS inbox or retrieve notifications that were not captured. Banks and apps use different formats, so capture cannot be guaranteed complete or mistake-free. You can turn off either Android permission or switch off automatic import.

## 8. Documents, import, export, backup, and sync

- **Financial Documents**: add a receipt, invoice, statement, or other document, review its saved details, open an attached file when available, or delete it. Keep a separate secure copy of important originals.
- **Data & Backups**: choose **Export JSON Backup** for a structured ledger backup, **Export Transactions CSV** for spreadsheet use, or **Import JSON / CSV** to restore a FinanceOS backup or add supported transaction rows. When Supabase is configured, this page also offers a confirmed cloud merge. Matching records may be updated with cloud values; unmatched local records are kept, and unsynced local-only transactions may be sent to the signed-in cloud account. No records are deleted.
- **Cloud Sync**: open Settings to see whether Supabase is configured and when records last synced. The manual sync action appears only when the service is configured. If it is unavailable, records remain stored locally on the device.

Exports contain sensitive financial information. Save them only in a trusted, protected location. Make a backup before importing or restoring unfamiliar data.

## 9. Settings, privacy, and sign-in

Open Settings with the person icon on Home or **More → System Preferences**.

- **Replay the app tour** returns to Home and opens the guide.
- **Theme**: choose Dark, Light, or System. The optional Ambient Lighting Studio provides additional time/mood appearance choices.
- **App icon**: choose one of the installed FinanceOS icon styles.
- **Automatic Message Import**: it starts off. Choose whether to enable automatic ledger writes, keep **No fallback · Review unmatched**, or intentionally select a fallback account. You can change the same on/off switch from the SMS Parser page. **Manage automatic message capture** reviews or enables the Android permissions; those permissions do not turn automatic ledger writes on by themselves.
- **Cloud Record Sync**: check whether Supabase is configured and when the app last recorded a successful sync. The sync action appears when Supabase is configured; it requires a signed-in account and sends the local/cloud merged ledger to the configured service.
- **Privacy Mode** masks financial amounts on Home and Analytics and account balances on Accounts. Individual account cards can also be masked independently. **Hide pages you don't use** removes selected More pages and blocks those pages from opening until you switch them back on in Settings. Hidden pages keep their data.
- **App lock** is optional. Turn it on to require your phone's fingerprint, face unlock, or device PIN when FinanceOS opens after being in the background. This uses the phone's secure prompt and does not replace or store your FinanceOS account password. Keep a screen lock set on the phone if you enable it.
- **Credential safety**: do not give FinanceOS bank passwords, UPI PINs, CVVs, or OTPs.
- The former whole-ledger reset control is no longer in Settings. Export a backup before restoring unfamiliar data; there is no routine “clean ledger” action.
- **Sign out** asks for confirmation. On a configured cloud account, sign-in is needed for authenticated cloud features.

When no Supabase service is configured, the app works as a local ledger. Creating an online account, password recovery email, or cloud restore cannot be verified or completed without the corresponding deployed service and credentials. Android must grant SMS receive and notification access once for automatic message capture; it only processes new messages, not the old inbox.

## 10. Troubleshooting and safe use

- **A balance looks wrong**: check the account balance and review transactions for duplicate, miscategorized, or missing entries. Imported data is not verified against your bank.
- **A transfer did not happen**: check the Savings funding/destination setup, available recorded balance, budgets’ unused action, and sweep history. The sweep is an internal record, not a bank transfer; Android may delay scheduled work.
- **A message is missing or parsed incorrectly**: use the manual parser, check notification access, and review the message fields before import. Do not assume every finance notification will match.
- **Cloud actions are unavailable**: confirm the app environment has Supabase configuration and that you are signed in. No successful cloud workflow is promised when these are absent.

### Removed internal screens

Internal release QA, device checklists, security architecture notes, duplicate system-health pages, realtime diagnostics, cloud reconciliation, and sync-queue inspection were removed from the user app. Automatic synchronization and local background processing continue to use their internal services. The More menu now has one Data & Backups destination instead of separate pages that repeated import/export actions.
