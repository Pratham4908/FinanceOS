import {
  buildFinancialSnapshot,
  processFinancialQuery,
  formatINR,
  parseAffordabilityIntent,
  parseSavingsTarget,
} from "../lib/copilotEngine";
import { useFinanceStore } from "../lib/store";

describe("local Wealth Advisor calculations", () => {
  beforeEach(async () => {
    await useFinanceStore.getState().loadDemoSandboxData();
  });

  it("formats Indian currency and handles invalid numbers", () => {
    expect(formatINR(15000)).toBe("₹15,000");
    expect(formatINR(145000)).toBe("₹1,45,000");
    expect(formatINR(275617)).toBe("₹2,75,617");
    expect(formatINR(-500)).toBe("-₹500");
    expect(formatINR(Number.NaN)).toBe("—");
  });

  it("parses purchase amounts without inventing a default price", () => {
    expect(parseAffordabilityIntent("Can I afford a ₹15,000 phone?")).toMatchObject({ amount: 15000, item: "phone" });
    expect(parseAffordabilityIntent("Can I buy 50k laptop?")).toMatchObject({ amount: 50000, item: "laptop" });
    expect(parseAffordabilityIntent("Can I afford 1.5L car downpayment?")?.amount).toBe(150000);
    expect(parseAffordabilityIntent("Can I afford a phone?")).toBeNull();
  });

  it("reads a requested savings target and asks for one when it is missing", () => {
    expect(parseSavingsTarget("How can I save ₹2,000 next month?")).toBe(2000);
    expect(parseSavingsTarget("How can I save 5k next month?")).toBe(5000);
    expect(parseSavingsTarget("How to cut expenses?")).toBeNull();
  });

  it("calculates month totals and does not call account cash a spending budget", () => {
    const state = useFinanceStore.getState();
    const snapshot = buildFinancialSnapshot(state);
    expect(snapshot.liquidCash).toBeGreaterThanOrEqual(0);
    expect(Number.isFinite(snapshot.netWorth)).toBe(true);
    expect(snapshot.remainingDaysInMonth).toBeGreaterThanOrEqual(1);
    expect(snapshot.hasBudgetPlan).toBe(true);
    const noPlan = buildFinancialSnapshot({ ...state, budgets: [] });
    expect(noPlan.hasBudgetPlan).toBe(false);
    expect(noPlan.dailyBudgetPace).toBe(0);
  });

  it("counts only recurring payment occurrences within the next 30 days", () => {
    const state = useFinanceStore.getState();
    const snapshot = buildFinancialSnapshot({
      ...state,
      recurring: [
        { id: "monthly", name: "Rent", accountId: "a1", amount: 100, type: "expense", category: "Rent", frequency: "monthly", nextRun: "2026-01-31", active: true },
        { id: "weekly", name: "Travel", accountId: "a1", amount: 10, type: "expense", category: "Travel", frequency: "weekly", nextRun: "2026-01-31", active: true },
        { id: "later", name: "Annual fee", accountId: "a1", amount: 500, type: "expense", category: "Fees", frequency: "yearly", nextRun: "2026-08-01", active: true },
      ],
    }, new Date(2026, 0, 31, 12));

    expect(snapshot.upcomingBillOccurrences).toHaveLength(7);
    expect(snapshot.upcomingBillsSum).toBe(250);
    expect(snapshot.upcomingBills.map((bill) => bill.name)).toEqual(["Rent", "Travel"]);
  });

  it("answers spending pace from set category limits and avoids a false safe-to-spend claim", () => {
    const reply = processFinancialQuery("How much can I spend this week?", useFinanceStore.getState());
    expect(reply.sender).toBe("advisor");
    expect(reply.text).toContain("budget calculation");
    expect(reply.text).toContain("bank balance");
    expect(reply.text).not.toContain("safely spend");
    expect(reply.metrics?.length).toBeGreaterThanOrEqual(3);
  });

  it("reports missing expense data without implying no expenses happened", () => {
    const state = useFinanceStore.getState();
    const reply = processFinancialQuery("Where did my money go this month?", { ...state, transactions: [] });
    expect(reply.text).toContain("no expense transactions saved");
    expect(reply.text).toContain("doesn't confirm");
  });

  it("flags expense descriptions that may be internal savings transfers without editing them", () => {
    const state = useFinanceStore.getState();
    const now = new Date();
    const date = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
    const possibleTransfer = {
      id: "possible-internal-transfer",
      accountId: "a1",
      amount: 100,
      type: "expense" as const,
      category: "Other",
      merchant: "Transfer to a Saving Account",
      date,
      source: "manual" as const,
    };
    const reply = processFinancialQuery("Where did my money go this month?", {
      ...state,
      transactions: [possibleTransfer],
    });

    expect(reply.text).toContain("may describe a transfer");
    expect(reply.text).toContain("currently counts it as spending");
    expect(possibleTransfer.type).toBe("expense");
  });

  it("compares an amount only with saved balances and scheduled expenses", () => {
    const reply = processFinancialQuery("Can I afford a ₹15,000 phone?", useFinanceStore.getState());
    expect(reply.text).toContain("15,000");
    expect(reply.text).toContain("not a personal recommendation");
    expect(reply.actionCard?.actionLabel).toBe("Open Goals");
  });

  it("gives a measured savings plan without promising an automated bank transfer", () => {
    const reply = processFinancialQuery("How can I save ₹2,000 next month?", useFinanceStore.getState());
    expect(reply.text).toContain("2,000");
    expect(reply.text).toContain("does not move money at your bank");
    expect(reply.text).not.toContain("securely lock");
    expect(reply.actionCard?.type).toBe("deposit_savings");
  });

  it("shows portfolio values without promising investment performance", () => {
    const state = useFinanceStore.getState();
    const reply = processFinancialQuery("Explain my investments in simple English.", {
      ...state,
      holdings: [{ id: "h1", symbol: "ABC", name: "Fund", quantity: 2, averageCost: 100, currentPrice: 110, assetClass: "mutual_fund", currency: "INR" }],
    });
    expect(reply.text).toContain("saved investment");
    expect(reply.text).toContain("prices saved in FinanceOS");
    expect(reply.text).not.toContain("beat inflation");
    expect(reply.metrics).toBeDefined();
  });

  it("asks for essential spending records before estimating an emergency fund", () => {
    const state = useFinanceStore.getState();
    const reply = processFinancialQuery("Do I have an emergency fund?", { ...state, transactions: [] });
    expect(reply.text).toContain("can't estimate an emergency-fund target");
  });

  it("handles questions outside its supported local data instead of returning unrelated numbers", () => {
    const reply = processFinancialQuery("Tell me a joke", useFinanceStore.getState());
    expect(reply.text).toContain("didn't recognize that question");
    expect(reply.text).not.toContain("Net Worth");
  });
});
