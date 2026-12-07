import AsyncStorage from "@react-native-async-storage/async-storage";

const HIDDEN_PAGES_KEY = "financeos_hidden_pages_v1";

export const PAGE_VISIBILITY_ITEMS = [
  { path: "/sms-tracker", title: "SMS Parser", description: "Review and import message alerts" },
  { path: "/accounts", title: "Accounts & Banks", description: "Manage accounts and balances" },
  { path: "/data", title: "Data & Backups", description: "Import, export, and restore records" },
  { path: "/documents", title: "Financial Documents", description: "Keep receipts and finance documents" },
  { path: "/savings", title: "Savings & Wealth Vault", description: "Review savings and budget surplus" },
  { path: "/fixed-deposits", title: "Fixed Deposits", description: "Track deposit terms and maturity" },
  { path: "/recurring", title: "Recurring Payments", description: "Manage scheduled income and bills" },
  { path: "/calendar", title: "Calendar & Due Dates", description: "Review upcoming payments and reminders" },
  { path: "/more-assets", title: "Assets", description: "Track property and valuables" },
  { path: "/liabilities", title: "Liabilities", description: "Track loans and outstanding balances" },
  { path: "/investments", title: "Investments", description: "Track holdings and investment activity" },
  { path: "/more-analytics", title: "Wealth Analytics", description: "Review cash flow and spending" },
  { path: "/reports", title: "Reports", description: "Review monthly income and spending" },
  { path: "/insights", title: "Insights", description: "Review patterns in saved records" },
  { path: "/alerts", title: "Alerts", description: "Review reminders from saved records" },
  { path: "/networth", title: "Net Worth", description: "Review accounts, assets, and debts" },
] as const;

const PAGE_PATHS = new Set<string>(PAGE_VISIBILITY_ITEMS.map((item) => item.path));

export async function getHiddenPagePaths(): Promise<string[]> {
  try {
    const raw = await AsyncStorage.getItem(HIDDEN_PAGES_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return [...new Set(parsed.filter((path): path is string => typeof path === "string" && PAGE_PATHS.has(path)))];
  } catch {
    return [];
  }
}

export async function setPageVisible(path: string, visible: boolean): Promise<string[]> {
  if (!PAGE_PATHS.has(path)) throw new Error("This page cannot be hidden from the app menu.");
  const hiddenPaths = new Set(await getHiddenPagePaths());
  if (visible) hiddenPaths.delete(path);
  else hiddenPaths.add(path);
  const next = [...hiddenPaths];
  await AsyncStorage.setItem(HIDDEN_PAGES_KEY, JSON.stringify(next));
  return next;
}

export function isPageHidden(path: string, hiddenPaths: string[]): boolean {
  return hiddenPaths.includes(path);
}
