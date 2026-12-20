export type AppTourStep = {
  id: string;
  icon: string;
  accent: "primary" | "green" | "gold" | "violet";
  eyebrow: string;
  title: string;
  button: string;
  description: string;
  where: string;
};

/** A practical walkthrough of the controls users need to know first. */
export const APP_TOUR_STEPS: AppTourStep[] = [
  { id: "home-overview", icon: "home-outline", accent: "primary", eyebrow: "HOME · OVERVIEW", title: "Read your Home screen", button: "Account cards and summary cards", description: "Home brings together saved account balances, recent activity, budget progress, and upcoming items. These totals come from records in FinanceOS; the app does not sign in to your bank.", where: "Tap Home on the bottom bar" },
  { id: "hide-all-balances", icon: "eye-off-outline", accent: "gold", eyebrow: "HOME · PRIVACY", title: "Hide every balance", button: "Eye button in the Home header", description: "Tap the eye to mask balances across Home and analytics. Tap it again to show them. You can hide one account at a time from Accounts as well.", where: "Home · top-right eye button" },
  { id: "quick-actions", icon: "add-circle-outline", accent: "primary", eyebrow: "QUICK ACTION", title: "Open the action menu", button: "Quick Action + on the bottom bar", description: "This opens shortcuts for recording income or spending, moving money between saved accounts, importing a message, and opening Wealth Advisor.", where: "Bottom bar · large + button" },
  { id: "add-expense", icon: "remove-circle-outline", accent: "green", eyebrow: "QUICK ACTION · EXPENSE", title: "Record a UPI expense", button: "Add expense · account choice · Save", description: "Choose an amount, category, and payment method. FinanceOS suggests a compatible account; the account named under Paid from is the balance that will decrease.", where: "Quick Action + · Add Expense, or Activity · +" },
  { id: "transfer", icon: "swap-horizontal-outline", accent: "violet", eyebrow: "QUICK ACTION · TRANSFER", title: "Move a record between accounts", button: "Transfer · From · To · Save", description: "Choose different source and destination accounts. The source goes down and the destination goes up; an internal transfer is excluded from spending budgets. It does not move money at your bank.", where: "Quick Action + · Transfer" },
  { id: "activity-search", icon: "search-outline", accent: "primary", eyebrow: "ACTIVITY · FIND", title: "Find a transaction", button: "Search and filter controls", description: "Search by merchant or description, then narrow the list by type, category, date, or the activity timeline. Clear filters restores the full list.", where: "Tap Activity · search and filter row" },
  { id: "activity-add", icon: "create-outline", accent: "green", eyebrow: "ACTIVITY · ADD", title: "Choose the account a record changes", button: "Record Transaction · Paid from account", description: "An expense reduces the account named under Paid from; income increases the account you choose. Payment method and account are separate, so check Paid from before saving.", where: "Activity · + · payment method and account fields" },
  { id: "activity-review", icon: "receipt-outline", accent: "gold", eyebrow: "ACTIVITY · REVIEW", title: "Open and remove a record", button: "Transaction row · Delete", description: "Tap a row to view its details. Delete asks for confirmation and restores that transaction's balance effect. Use it only for a record you really want removed.", where: "Activity · tap a transaction row" },
  { id: "activity-select", icon: "checkbox-outline", accent: "violet", eyebrow: "ACTIVITY · SELECT", title: "Manage several records", button: "Long-press · Duplicate · Export · Delete", description: "Long-press a record to select it. You can duplicate, copy selected rows to the clipboard, or delete them after confirmation. Export copies data; it does not send it to a bank.", where: "Activity · long-press a transaction" },
  { id: "budget-create", icon: "pie-chart-outline", accent: "gold", eyebrow: "BUDGETS · PLAN", title: "Set a monthly limit", button: "Add Budget · category · monthly limit", description: "A budget tracks spending in one category. Editing its limit changes the plan, not your account balance.", where: "Tap Budgets · Add Budget" },
  { id: "budget-unused", icon: "calendar-outline", accent: "green", eyebrow: "BUDGETS · MONTH END", title: "Choose what unused budget means", button: "Carry forward or send to Savings", description: "Carry forward adds unused room to the next month. Send to Savings creates an internal ledger transfer only when your eligible source and Savings accounts are configured.", where: "Budgets · edit a category's unused-budget option" },
  { id: "goals", icon: "flag-outline", accent: "violet", eyebrow: "GOALS · PROGRESS", title: "Track a savings target", button: "Add Goal · update progress", description: "Name a target, set its amount, and update progress as you save. Goal progress is a plan; it does not transfer money automatically.", where: "Tap Goals on the bottom bar" },
  { id: "account-hide", icon: "eye-off-outline", accent: "gold", eyebrow: "ACCOUNTS · PRIVACY", title: "Hide one account balance", button: "Eye control on an account card", description: "Each account has its own Hide balance control. This masks that account on Accounts and Home. The global eye in Home can hide all balances at once.", where: "More · Accounts & Banks · tap Hide balance" },
  { id: "account-manage", icon: "wallet-outline", accent: "primary", eyebrow: "ACCOUNTS · MANAGE", title: "Add or update an account", button: "Add Account · Edit · Delete", description: "Keep bank, cash, card, wallet, or investment balances in sync with your own records. Delete is confirmed and may be blocked while transactions still reference the account.", where: "More · Accounts & Banks" },
  { id: "more-menu", icon: "apps-outline", accent: "green", eyebrow: "MORE · NAVIGATION", title: "Find the rest of FinanceOS", button: "A More row opens its page", description: "More groups accounts, schedules, savings, investments, insights, reports, and settings. Use the Home icon in its header to return to Home.", where: "Tap More on the bottom bar" },
  { id: "hide-pages", icon: "eye-off-outline", accent: "violet", eyebrow: "SETTINGS · PERSONALISE", title: "Hide pages you do not use", button: "Choose visible pages · on/off switches", description: "Turn off a page to remove it from More and block it from opening elsewhere in the app. Return to Settings to show it again. Hidden pages keep their saved data.", where: "More · System Preferences · Hide pages you don't use" },
  { id: "message-import", icon: "chatbubbles-outline", accent: "primary", eyebrow: "MESSAGE IMPORT", title: "Review captured finance messages", button: "Automatic import · account choice · review list", description: "On Android, optional SMS and notification access can capture new finance alerts. Clear matches can be added; uncertain matches stay for review. FinanceOS does not read old SMS history.", where: "More · SMS Parser, or Settings · Automatic Message Import" },
  { id: "savings", icon: "wallet-outline", accent: "green", eyebrow: "SAVINGS · RULES", title: "Choose what surplus should do", button: "Savings source · destination · month-end rule", description: "Savings stores your plan and internal records. Carry-forward and Savings transfer are separate budget choices; a ledger transfer is not a real bank transfer.", where: "More · Savings & Wealth Vault" },
  { id: "fixed-deposits", icon: "lock-closed-outline", accent: "gold", eyebrow: "FIXED DEPOSITS", title: "Track an FD's full term", button: "Add FD · dates · amount · maturity", description: "Save the principal, rate, start date, tenure, maturity date, and expected maturity amount. The tracker records details only; it cannot open, renew, or withdraw a deposit.", where: "More · Fixed Deposits" },
  { id: "recurring", icon: "repeat-outline", accent: "violet", eyebrow: "RECURRING", title: "Schedule a reminder", button: "Add recurring rule · next date · active switch", description: "A recurring rule helps forecast repeated bills or income. Review the account, amount, and next date carefully; scheduled app records are not bank mandates.", where: "More · Recurring Payments" },
  { id: "calendar", icon: "calendar-outline", accent: "primary", eyebrow: "CALENDAR", title: "Review upcoming dates", button: "Calendar day and payment rows", description: "Calendar groups saved goals, recurring items, and due dates. It is a planning view based on information already in the app.", where: "More · Calendar & Due Dates" },
  { id: "assets-debts", icon: "cube-outline", accent: "green", eyebrow: "ASSETS & LIABILITIES", title: "Track what you own and owe", button: "Add · Edit · Delete", description: "Assets record estimated values; liabilities record outstanding debt. Update estimates when they change. These entries do not connect to a lender or valuation service.", where: "More · Assets or Liabilities" },
  { id: "investments", icon: "trending-up-outline", accent: "gold", eyebrow: "INVESTMENTS", title: "Review holdings and activity", button: "Add holding · Investment activity", description: "Holdings and the activity ledger organize your investment records. Values may be manual; check their source and date before relying on them.", where: "More · Investments · Investment activity" },
  { id: "reports", icon: "bar-chart-outline", accent: "violet", eyebrow: "REVIEW & INSIGHTS", title: "Understand recorded patterns", button: "Analytics · Reports · Insights · Alerts", description: "These pages summarize transactions and reminders already saved in FinanceOS. They are useful for review, but do not predict or verify your bank's live balance.", where: "More · Wealth Analytics, Reports, Insights, or Alerts" },
  { id: "app-lock", icon: "shield-checkmark-outline", accent: "primary", eyebrow: "SETTINGS · SECURITY", title: "Lock the app when you choose", button: "App lock switch · phone fingerprint, face, or PIN", description: "App lock is optional and uses your phone's security check when FinanceOS opens again. Your FinanceOS account password is separate and stays available for account sign-in.", where: "More · System Preferences · App lock" },
  { id: "privacy-theme", icon: "settings-outline", accent: "green", eyebrow: "SETTINGS · PREFERENCES", title: "Set privacy and appearance", button: "Hide all balances · theme · message access", description: "Use Settings to hide all balances, change light/dark/system theme, manage message permissions, and check whether cloud sync is configured.", where: "More · System Preferences" },
  { id: "data-backup", icon: "document-text-outline", accent: "gold", eyebrow: "DATA & BACKUPS", title: "Export a copy of your records", button: "Export JSON Backup · Export Transactions CSV", description: "Export makes a file or clipboard copy. Import or restore can replace or add records, so review the selected file and backup before confirming.", where: "More · Data & Backups" },
];

/** Routes FinanceOS through the screen discussed in each tour step. */
export const APP_TOUR_ROUTES: Record<string, string> = {
  "home-overview": "/(tabs)/home",
  "hide-all-balances": "/(tabs)/home",
  "quick-actions": "/(tabs)/home",
  "add-expense": "/(tabs)/transactions",
  transfer: "/(tabs)/home",
  "activity-search": "/(tabs)/transactions",
  "activity-add": "/(tabs)/transactions",
  "activity-review": "/(tabs)/transactions",
  "activity-select": "/(tabs)/transactions",
  "budget-create": "/(tabs)/budgets",
  "budget-unused": "/(tabs)/budgets",
  goals: "/(tabs)/goals",
  "account-hide": "/accounts",
  "account-manage": "/accounts",
  "more-menu": "/(tabs)/more",
  "hide-pages": "/settings",
  "message-import": "/sms-tracker",
  savings: "/savings",
  "fixed-deposits": "/fixed-deposits",
  recurring: "/recurring",
  calendar: "/calendar",
  "assets-debts": "/more-assets",
  investments: "/investments",
  reports: "/more-analytics",
  "app-lock": "/settings",
  "privacy-theme": "/settings",
  "data-backup": "/data",
};
