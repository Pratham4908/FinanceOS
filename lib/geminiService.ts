import { isIncomeCashflowTransaction, isSameLocalMonth } from "./finance";
import { processFinancialQuery, CopilotMessage, buildFinancialSnapshot } from "./copilotEngine";
import { supabase } from "./supabase";
import { useFinanceStore } from "./store";
import { Transaction } from "./types";

export type AiProviderMode = "gemini_live" | "on_device_deterministic";

export interface MinimizedFinancialContext {
  currency: "INR";
  accountsCount: number;
  liquidCash: number;
  creditCardDebt: number;
  loanDebt: number;
  totalInvestments: number;
  totalFDs: number;
  netWorth: number;
  thisMonthIncome: number;
  thisMonthExpense: number;
  lastMonthIncome: number;
  lastMonthExpense: number;
  thisWeekIncome: number;
  thisWeekExpense: number;
  topCategories: { category: string; amount: number; percent: number }[];
  budgetRemaining: number;
  upcomingRecurring: { name: string; amount: number; date: string; frequency: string }[];
  goalsSummary: { name: string; target: number; current: number }[];
  holdingsSummary: { assetClass: string; count: number; currentValue: number }[];
  investmentDisclaimer: string;
}

export const INVESTMENT_INFORMATIONAL_DISCLAIMER =
  "Informational only: portfolio values reflect manually entered or locally tracked records in FinanceOS and do not guarantee future returns or constitute financial advice.";

const CLIENT_RATE_WINDOW_MS = 60_000;
const CLIENT_MAX_CALLS_PER_MINUTE = 12;
const clientCallHistory: number[] = [];

function checkClientRateLimit(): boolean {
  const now = Date.now();
  while (clientCallHistory.length > 0 && now - clientCallHistory[0] >= CLIENT_RATE_WINDOW_MS) {
    clientCallHistory.shift();
  }
  if (clientCallHistory.length >= CLIENT_MAX_CALLS_PER_MINUTE) {
    return false;
  }
  clientCallHistory.push(now);
  return true;
}

/**
 * Strips sensitive identifiers (account numbers, emails, phone numbers, raw SMS text)
 * before any backend Gemini API call.
 */
export function buildMinimizedFinancialContext(
  state: ReturnType<typeof useFinanceStore.getState>,
  now = new Date()
): MinimizedFinancialContext {
  const snap = buildFinancialSnapshot(state, now);

  const byAssetClass = new Map<string, { assetClass: string; count: number; currentValue: number }>();
  for (const h of snap.holdings) {
    const key = h.assetClass || "other";
    const prev = byAssetClass.get(key) ?? { assetClass: key, count: 0, currentValue: 0 };
    prev.count += 1;
    prev.currentValue += Math.max(0, Number(h.quantity || 0) * Number(h.currentPrice || 0));
    byAssetClass.set(key, prev);
  }

  return {
    currency: "INR",
    accountsCount: snap.accountsCount,
    liquidCash: snap.liquidCash,
    creditCardDebt: snap.creditCardDebt,
    loanDebt: snap.loanDebt,
    totalInvestments: snap.totalInvestments,
    totalFDs: snap.totalFDs,
    netWorth: snap.netWorth,
    thisMonthIncome: snap.thisMonthIncome,
    thisMonthExpense: snap.thisMonthExpense,
    lastMonthIncome: snap.lastMonthIncome,
    lastMonthExpense: snap.lastMonthExpense,
    thisWeekIncome: snap.thisWeekIncome,
    thisWeekExpense: snap.thisWeekExpense,
    topCategories: snap.topCategories.slice(0, 8),
    budgetRemaining: snap.budgetLeft,
    upcomingRecurring: snap.upcomingBillOccurrences.slice(0, 8),
    goalsSummary: snap.activeGoals.slice(0, 8).map((g) => ({
      name: g.name,
      target: g.target,
      current: g.current,
    })),
    holdingsSummary: [...byAssetClass.values()],
    investmentDisclaimer: INVESTMENT_INFORMATIONAL_DISCLAIMER,
  };
}

async function invokeGeminiEdgeFunction<T = any>(
  task: "copilot_qa" | "voice_parse" | "anomaly_and_budget_insights" | "nl_transaction_search" | "financial_report",
  query: string,
  financialContext: Record<string, unknown>
): Promise<T | null> {
  if (!supabase || !checkClientRateLimit()) return null;

  try {
    const sessionRes = await supabase.auth.getSession();
    if (!sessionRes.data?.session?.access_token) return null;

    const { data, error } = await supabase.functions.invoke("gemini-copilot", {
      body: { task, query, financialContext },
    });

    if (error || !data || data.ok !== true || !data.data) {
      return null;
    }
    return data.data as T;
  } catch {
    return null;
  }
}

export async function askGeminiFinancialCopilot(
  query: string,
  state: ReturnType<typeof useFinanceStore.getState> = useFinanceStore.getState()
): Promise<{
  message: CopilotMessage;
  provider: AiProviderMode;
}> {
  const cleanQuery = (query || "").trim();
  const context = buildMinimizedFinancialContext(state);

  const live = await invokeGeminiEdgeFunction<{
    summary?: string;
    metrics?: Array<{ label: string; value: string; color?: "green" | "blue" | "gold" | "rose" | "purple" }>;
    recommendations?: string[];
    followUps?: string[];
    disclaimer?: string;
  }>("copilot_qa", cleanQuery, context as unknown as Record<string, unknown>);

  if (live && typeof live.summary === "string" && live.summary.trim().length > 0) {
    const recs = Array.isArray(live.recommendations) && live.recommendations.length
      ? `\n\n${live.recommendations.map((r) => `• ${r}`).join("\n")}`
      : "";
    const disc = live.disclaimer || (/invest|portfolio|stock|mutual|fd/i.test(cleanQuery) ? `\n\n${INVESTMENT_INFORMATIONAL_DISCLAIMER}` : "");
    return {
      provider: "gemini_live",
      message: {
        id: `gemini_${Date.now()}`,
        sender: "copilot",
        timestamp: new Date().toISOString(),
        text: `${live.summary.trim()}${recs}${disc ? `\n\n${disc}` : ""}`,
        metrics: Array.isArray(live.metrics) ? live.metrics.slice(0, 4) : undefined,
        followUps: Array.isArray(live.followUps) ? live.followUps.slice(0, 4) : undefined,
      },
    };
  }

  // Deterministic grounded fallback using exact FinanceOS ledger figures
  const localMsg = processFinancialQuery(cleanQuery, state);
  return {
    provider: "on_device_deterministic",
    message: localMsg,
  };
}

export interface NaturalLanguageSearchFilters {
  textQuery: string | null;
  category: string | null;
  paymentMethod: string | null;
  type: "income" | "expense" | "transfer" | "refund" | null;
  minAmount: number | null;
  maxAmount: number | null;
  minExclusive?: boolean;
  maxExclusive?: boolean;
  dateFrom: string | null;
  dateTo: string | null;
}

export interface NaturalLanguageSearchResult {
  matches: Transaction[];
  filters: NaturalLanguageSearchFilters;
  explanation: string;
  provider: AiProviderMode;
}

export function extractDeterministicSearchFilters(
  query: string,
  now = new Date()
): NaturalLanguageSearchFilters {
  const lower = (query || "").toLowerCase();

  let type: NaturalLanguageSearchFilters["type"] = null;
  if (/\b(?:income|salary|received|earned|credited)\b/.test(lower)) type = "income";
  else if (/\b(?:refund|cashback)\b/.test(lower)) type = "refund";
  else if (/\b(?:transfer|sent)\b/.test(lower)) type = "transfer";
  else if (/\b(?:expense|expenses|spent|paid|payments|purchases)\b/.test(lower)) type = "expense";

  let paymentMethod: string | null = null;
  if (/\b(?:upi|gpay|phonepe|paytm|bhim)\b/.test(lower)) paymentMethod = "UPI";
  else if (/\b(?:cash)\b/.test(lower)) paymentMethod = "Cash";
  else if (/\b(?:credit card|debit card|card)\b/.test(lower)) paymentMethod = "Card";

  let minAmount: number | null = null;
  let maxAmount: number | null = null;
  let minExclusive = false;
  let maxExclusive = false;
  const overMatch = lower.match(/\b(?:over|above|more than|greater than|>)\s*(?:rs\.?|inr|₹)?\s*(\d[\d,]*)/i);
  const underMatch = lower.match(/\b(?:under|below|less than|<)\s*(?:rs\.?|inr|₹)?\s*(\d[\d,]*)/i);
  if (overMatch?.[1]) {
    minAmount = Number(overMatch[1].replace(/,/g, ""));
    minExclusive = true;
  }
  if (underMatch?.[1]) {
    maxAmount = Number(underMatch[1].replace(/,/g, ""));
    maxExclusive = true;
  }

  let dateFrom: string | null = null;
  let dateTo: string | null = null;
  if (/\btoday\b/.test(lower)) {
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0);
    dateFrom = start.toISOString();
    dateTo = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59).toISOString();
  } else if (/\bthis week\b/.test(lower)) {
    const start = new Date(now);
    start.setDate(now.getDate() - 6);
    start.setHours(0, 0, 0, 0);
    dateFrom = start.toISOString();
  } else if (/\blast month\b/.test(lower)) {
    const start = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const end = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59);
    dateFrom = start.toISOString();
    dateTo = end.toISOString();
  } else if (/\bthis month\b/.test(lower)) {
    dateFrom = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
  }

  const categoryKeywords = [
    "food", "transport", "travel", "shopping", "entertainment", "bills",
    "rent", "healthcare", "education", "personal care", "subscriptions",
    "investments", "savings", "loans", "family", "salary",
  ];
  const category = categoryKeywords.find((kw) => lower.includes(kw)) ?? null;

  // Remaining specific merchant/keyword after removing structural tokens
  const strippedText = lower
    .replace(/\b(?:find|show|search|list|get|all|my|the|in|on|at|for|from|with|expenses?|transactions?|payments?|income|this week|this month|last month|today|over|above|more than|greater than|under|below|less than|upi|cash|card|credit card|debit card|rs|inr)\b/g, " ")
    .replace(/₹\s*\d[\d,]*/g, " ")
    .replace(/\b\d[\d,]*\b/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  const textQuery = strippedText && (!category || strippedText !== category) ? strippedText : null;

  return {
    textQuery,
    category,
    paymentMethod,
    type,
    minAmount,
    maxAmount,
    minExclusive,
    maxExclusive,
    dateFrom,
    dateTo,
  };
}

export function applySearchFilters(
  transactions: Transaction[],
  filters: NaturalLanguageSearchFilters
): Transaction[] {
  return transactions.filter((t) => {
    if (filters.type && t.type !== filters.type) return false;
    if (filters.category && !(t.category || "").toLowerCase().includes(filters.category.toLowerCase())) {
      return false;
    }
    if (filters.paymentMethod && !(t.paymentMethod || "").toLowerCase().includes(filters.paymentMethod.toLowerCase())) {
      return false;
    }
    if (filters.minAmount !== null && (filters.minExclusive ? t.amount <= filters.minAmount : t.amount < filters.minAmount)) return false;
    if (filters.maxAmount !== null && (filters.maxExclusive ? t.amount >= filters.maxAmount : t.amount > filters.maxAmount)) return false;
    const tMs = new Date(t.date).getTime();
    if (filters.dateFrom && tMs < new Date(filters.dateFrom).getTime()) return false;
    if (filters.dateTo && tMs > new Date(filters.dateTo).getTime()) return false;
    if (filters.textQuery) {
      const hay = `${t.merchant || ""} ${t.note || ""} ${t.category || ""} ${t.subcategory || ""}`.toLowerCase();
      if (!hay.includes(filters.textQuery.toLowerCase())) return false;
    }
    return true;
  });
}

export async function searchTransactionsNaturalLanguage(
  query: string,
  state: ReturnType<typeof useFinanceStore.getState> = useFinanceStore.getState(),
  now = new Date()
): Promise<NaturalLanguageSearchResult> {
  const localFilters = extractDeterministicSearchFilters(query, now);
  const context = buildMinimizedFinancialContext(state, now);

  const live = await invokeGeminiEdgeFunction<{
    explanation?: string;
    filters?: Partial<NaturalLanguageSearchFilters>;
  }>("nl_transaction_search", query, context as unknown as Record<string, unknown>);

  const filters: NaturalLanguageSearchFilters = live?.filters
    ? {
        textQuery: live.filters.textQuery ?? localFilters.textQuery,
        category: live.filters.category ?? localFilters.category,
        paymentMethod: live.filters.paymentMethod ?? localFilters.paymentMethod,
        type: live.filters.type ?? localFilters.type,
        minAmount: live.filters.minAmount ?? localFilters.minAmount,
        maxAmount: live.filters.maxAmount ?? localFilters.maxAmount,
        dateFrom: live.filters.dateFrom ?? localFilters.dateFrom,
        dateTo: live.filters.dateTo ?? localFilters.dateTo,
      }
    : localFilters;

  const matches = applySearchFilters(state.transactions || [], filters);
  return {
    matches,
    filters,
    provider: live?.filters ? "gemini_live" : "on_device_deterministic",
    explanation:
      live?.explanation ||
      `Found ${matches.length} matching transaction${matches.length === 1 ? "" : "s"} in your saved FinanceOS ledger.`,
  };
}

export interface SmartIntelligenceReport {
  provider: AiProviderMode;
  anomalies: Array<{ title: string; detail: string; severity: "info" | "warning" | "critical" }>;
  budgetRecommendations: string[];
  recurringCandidates: Array<{ merchant: string; averageAmount: number; occurrences: number }>;
  monthlySummary: string;
  disclaimer: string;
}

export function computeLocalSmartIntelligence(
  state: ReturnType<typeof useFinanceStore.getState>,
  now = new Date()
): Omit<SmartIntelligenceReport, "provider"> {
  const transactions = state.transactions || [];
  const expenses = transactions.filter((t) => t.type === "expense" || t.type === "fee");
  const snap = buildFinancialSnapshot(state, now);

  // 1. Category-aware anomaly detection (> 2.2x category mean and > ₹500)
  const byCategory = new Map<string, number[]>();
  for (const tx of expenses) {
    const key = tx.category || "Other";
    const list = byCategory.get(key) ?? [];
    list.push(tx.amount);
    byCategory.set(key, list);
  }
  const anomalies: SmartIntelligenceReport["anomalies"] = [];
  for (const tx of expenses.slice(0, 40)) {
    const group = byCategory.get(tx.category || "Other") ?? [];
    if (group.length < 3) continue;
    const mean = group.reduce((s, v) => s + v, 0) / group.length;
    if (tx.amount >= Math.max(500, mean * 2.2)) {
      anomalies.push({
        title: `Unusual ${tx.category} spike`,
        detail: `${tx.merchant || tx.category} (₹${tx.amount.toLocaleString("en-IN")}) is ${(tx.amount / mean).toFixed(1)}x your typical ${tx.category} spend.`,
        severity: tx.amount >= mean * 3 ? "warning" : "info",
      });
    }
  }

  // 2. Budget recommendations
  const budgetRecommendations: string[] = [];
  for (const budget of state.budgets || []) {
    const spent = snap.topCategories.find((c) => c.category.toLowerCase() === budget.category.toLowerCase())?.amount ?? 0;
    if (budget.monthlyLimit > 0 && spent > budget.monthlyLimit) {
      budgetRecommendations.push(
        `${budget.category} exceeded its ₹${budget.monthlyLimit.toLocaleString("en-IN")} monthly limit by ₹${(spent - budget.monthlyLimit).toLocaleString("en-IN")}.`
      );
    } else if (budget.monthlyLimit > 0 && spent >= budget.monthlyLimit * 0.85) {
      budgetRecommendations.push(
        `${budget.category} is at ${Math.round((spent / budget.monthlyLimit) * 100)}% of its monthly budget.`
      );
    }
  }
  if (budgetRecommendations.length === 0 && snap.topCategories.length > 0 && !(state.budgets || []).length) {
    const top = snap.topCategories[0];
    budgetRecommendations.push(
      `Consider setting a monthly budget for ${top.category} (₹${top.amount.toLocaleString("en-IN")} recorded this month).`
    );
  }

  // 3. Recurring payment candidate detection (not yet in recurring rules)
  const existingRecurringNames = new Set((state.recurring || []).map((r) => r.name.toLowerCase()));
  const byMerchant = new Map<string, Transaction[]>();
  for (const tx of expenses) {
    const m = (tx.merchant || "").trim();
    if (!m || m.length < 2) continue;
    const key = m.toLowerCase();
    const list = byMerchant.get(key) ?? [];
    list.push(tx);
    byMerchant.set(key, list);
  }
  const recurringCandidates: SmartIntelligenceReport["recurringCandidates"] = [];
  for (const [, list] of byMerchant.entries()) {
    if (list.length < 2) continue;
    const displayName = (list[0].merchant || list[0].category).trim();
    if (existingRecurringNames.has(displayName.toLowerCase())) continue;
    const amounts = list.map((t) => t.amount);
    const avg = Math.round(amounts.reduce((s, v) => s + v, 0) / amounts.length);
    const withinTolerance = amounts.every((a) => Math.abs(a - avg) <= Math.max(25, avg * 0.15));
    const distinctMonths = new Set(list.map((t) => t.date.slice(0, 7)));
    if (withinTolerance && distinctMonths.size >= 2) {
      recurringCandidates.push({
        merchant: displayName,
        averageAmount: avg,
        occurrences: list.length,
      });
    }
  }

  const totalCashflowIncome = transactions
    .filter((t) => isIncomeCashflowTransaction(t))
    .filter((t) => isSameLocalMonth(t.date, now))
    .reduce((s, t) => s + t.amount, 0);

  const monthlySummary = `Recorded this month: ₹${totalCashflowIncome.toLocaleString("en-IN")} income vs ₹${snap.thisMonthExpense.toLocaleString("en-IN")} expenses across ${snap.expenseRecordCount} expense entries.`;

  return {
    anomalies: anomalies.slice(0, 5),
    budgetRecommendations: budgetRecommendations.slice(0, 5),
    recurringCandidates: recurringCandidates.slice(0, 5),
    monthlySummary,
    disclaimer: INVESTMENT_INFORMATIONAL_DISCLAIMER,
  };
}

export async function generateSmartFinancialIntelligence(
  state: ReturnType<typeof useFinanceStore.getState> = useFinanceStore.getState()
): Promise<SmartIntelligenceReport> {
  const local = computeLocalSmartIntelligence(state);
  const context = buildMinimizedFinancialContext(state);

  const live = await invokeGeminiEdgeFunction<{
    anomalies?: Array<{ title: string; detail: string; severity: "info" | "warning" | "critical" }>;
    budgetRecommendations?: string[];
    disclaimer?: string;
  }>("anomaly_and_budget_insights", "Analyze spending patterns, anomalies, and budget health.", context as unknown as Record<string, unknown>);

  if (live) {
    return {
      provider: "gemini_live",
      anomalies: Array.isArray(live.anomalies) && live.anomalies.length ? live.anomalies : local.anomalies,
      budgetRecommendations:
        Array.isArray(live.budgetRecommendations) && live.budgetRecommendations.length
          ? live.budgetRecommendations
          : local.budgetRecommendations,
      recurringCandidates: local.recurringCandidates,
      monthlySummary: local.monthlySummary,
      disclaimer: live.disclaimer || local.disclaimer,
    };
  }

  return {
    provider: "on_device_deterministic",
    ...local,
  };
}
