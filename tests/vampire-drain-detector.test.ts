import {
  auditVampireDrains,
  calculateTenYearOpportunityCost,
} from "../lib/vampireDrainDetector";
import { RecurringRule } from "../lib/store";
import { Transaction } from "../lib/types";

describe("Feature 42: Recurring Expense Audit & Vampire Drain Detector", () => {
  it("computes 10-year compounding opportunity cost accurately", () => {
    // ₹1,000/month @ 12% p.a. for 10 years compounds to ~₹2.3 Lakhs!
    const oppCost = calculateTenYearOpportunityCost(1000, 0.12);
    expect(oppCost).toBeGreaterThan(200000);
    expect(oppCost).toBeLessThan(260000);
  });

  it("detects OTT and subscription vampire drains from recurring ledger", () => {
    const sampleRecurring: RecurringRule[] = [
      {
        id: "rec-1",
        name: "Netflix Premium 4K",
        accountId: "a1",
        amount: 649,
        category: "Entertainment",
        frequency: "monthly",
        type: "expense",
        nextRun: "2026-11-15T00:00:00Z",
        active: true,
      },
      {
        id: "rec-2",
        name: "Gym Fitness Annual",
        accountId: "a1",
        amount: 18000,
        category: "Health",
        frequency: "yearly",
        type: "expense",
        nextRun: "2027-01-01T00:00:00Z",
        active: true,
      },
    ];

    const report = auditVampireDrains(sampleRecurring);

    // Monthly: 649 + (18000/12 = 1500) = 2149
    expect(report.totalMonthlyDrain).toBe(2149);
    expect(report.annualDrain).toBe(2149 * 12);
    expect(report.drains.length).toBe(2);
    expect(report.tenYearWealthLost).toBeGreaterThan(450000);

    const gym = report.drains.find((d) => d.name === "Gym Fitness Annual");
    expect(gym?.monthlyAmount).toBe(1500);
    expect(gym?.severity).toBe("high");
  });

  it("identifies drains from repetitive transaction patterns if no recurring items exist", () => {
    const txHistory: Transaction[] = [
      {
        id: "tx-1",
        accountId: "a1",
        amount: 299,
        type: "expense",
        category: "Entertainment",
        merchant: "Disney+ Hotstar",
        date: "2026-09-10T00:00:00Z",
        source: "manual",
      },
      {
        id: "tx-2",
        accountId: "a1",
        amount: 299,
        type: "expense",
        category: "Entertainment",
        merchant: "Disney+ Hotstar",
        date: "2026-10-10T00:00:00Z",
        source: "manual",
      },
    ];

    const report = auditVampireDrains([], txHistory);
    expect(report.drains.length).toBe(1);
    expect(report.drains[0].name).toBe("Disney+ Hotstar");
    expect(report.totalMonthlyDrain).toBe(299);
  });
});
