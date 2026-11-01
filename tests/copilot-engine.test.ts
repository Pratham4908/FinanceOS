import {
  buildFinancialSnapshot,
  processFinancialQuery,
  formatINR,
  parseAffordabilityIntent,
  parseSavingsTarget,
} from "../lib/copilotEngine";
import { useFinanceStore } from "../lib/store";

describe("FinancesOS AI Copilot Engine", () => {
  beforeEach(async () => {
    // Reset to deterministic test ledger
    const store = useFinanceStore.getState();
    await store.loadDemoSandboxData();
  });

  test("formatINR formats numbers in Indian numbering standard", () => {
    expect(formatINR(15000)).toBe("₹15,000");
    expect(formatINR(145000)).toBe("₹1,45,000");
    expect(formatINR(275617)).toBe("₹2,75,617");
    expect(formatINR(0)).toBe("₹0");
  });

  test("parseAffordabilityIntent extracts amounts and items", () => {
    const res1 = parseAffordabilityIntent("Can I afford a ₹15,000 phone?");
    expect(res1).not.toBeNull();
    expect(res1?.amount).toBe(15000);
    expect(res1?.item).toContain("phone");

    const res2 = parseAffordabilityIntent("Can I buy 50k laptop?");
    expect(res2).not.toBeNull();
    expect(res2?.amount).toBe(50000);
    expect(res2?.item).toContain("laptop");

    const res3 = parseAffordabilityIntent("can i afford 1.5L car downpayment?");
    expect(res3).not.toBeNull();
    expect(res3?.amount).toBe(150000);
  });

  test("parseSavingsTarget extracts savings target amount", () => {
    expect(parseSavingsTarget("How can I save ₹2,000 next month?")).toBe(2000);
    expect(parseSavingsTarget("How can I save 5k next month?")).toBe(5000);
    expect(parseSavingsTarget("How to cut expenses?")).toBe(2000); // default
  });

  test("Snapshot computes all financial dimensions without NaN", () => {
    const state = useFinanceStore.getState();
    const snap = buildFinancialSnapshot(state);

    expect(snap.liquidCash).toBeGreaterThanOrEqual(0);
    expect(snap.totalAssets).toBeGreaterThanOrEqual(0);
    expect(snap.netWorth).toBeDefined();
    expect(isNaN(snap.netWorth)).toBe(false);
    expect(snap.remainingDaysInMonth).toBeGreaterThanOrEqual(1);
    expect(snap.dailyDiscretionaryBudget).toBeGreaterThanOrEqual(0);
    expect(snap.weeklyDiscretionaryBudget).toBeGreaterThanOrEqual(0);
  });

  test("Q1: 'How much can I spend this week?' returns exact formula and metrics", () => {
    const state = useFinanceStore.getState();
    const reply = processFinancialQuery("How much can I spend this week?", state);

    expect(reply.sender).toBe("copilot");
    expect(reply.text).toContain("safe");
    expect(reply.text).toContain("Liquid Cash");
    expect(reply.metrics).toBeDefined();
    expect(reply.metrics!.length).toBeGreaterThanOrEqual(3);
    expect(reply.actionCard).toBeDefined();
  });

  test("Q2: 'Where did my money go this month?' provides categorized breakdown", () => {
    const state = useFinanceStore.getState();
    const reply = processFinancialQuery("Where did my money go this month?", state);

    expect(reply.sender).toBe("copilot");
    expect(reply.text).toContain("month");
    expect(reply.metrics).toBeDefined();
  });

  test("Q3: 'Can I afford a ₹15,000 phone?' computes buffer and safety verdict", () => {
    const state = useFinanceStore.getState();
    const reply = processFinancialQuery("Can I afford a ₹15,000 phone?", state);

    expect(reply.sender).toBe("copilot");
    expect(reply.text).toContain("15,000");
    expect(reply.metrics).toBeDefined();
    expect(reply.actionCard?.type).toBe("create_goal");
  });

  test("Q4: 'How can I save ₹2,000 next month?' returns concrete actionable cutbacks", () => {
    const state = useFinanceStore.getState();
    const reply = processFinancialQuery("How can I save ₹2,000 next month?", state);

    expect(reply.sender).toBe("copilot");
    expect(reply.text).toContain("2,000");
    expect(reply.actionCard?.type).toBe("deposit_savings");
  });

  test("Q5: 'Explain my investments in simple English' breaks down portfolio clearly", () => {
    const state = useFinanceStore.getState();
    const reply = processFinancialQuery("Explain my investments in simple English.", state);

    expect(reply.sender).toBe("copilot");
    expect(reply.text).toContain("invested");
    expect(reply.metrics).toBeDefined();
    expect(reply.actionCard?.type).toBe("view_investments");
  });

  test("Q6: Emergency fund inquiry returns funding ratio and gap", () => {
    const state = useFinanceStore.getState();
    const reply = processFinancialQuery("Do I have an emergency fund?", state);

    expect(reply.sender).toBe("copilot");
    expect(reply.text).toContain("emergency fund");
    expect(reply.metrics).toBeDefined();
  });

  test("Q7: Freeform questions show verified facts without hallucinations", () => {
    const state = useFinanceStore.getState();
    const reply = processFinancialQuery("What is the general status of my accounts?", state);

    expect(reply.sender).toBe("copilot");
    expect(reply.text).toContain("FinanceOS ledger");
    expect(reply.metrics).toBeDefined();
  });
});
