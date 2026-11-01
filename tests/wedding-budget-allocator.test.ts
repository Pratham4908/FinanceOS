import { calculateWeddingBudget } from "../lib/weddingBudgetAllocator";

describe("Feature 70: Wedding & Lifecycle Milestone Event Budget Allocator", () => {
  it("allocates ₹25 Lakhs wedding for 400 guests with 7% buffer and proper itemization", () => {
    const report = calculateWeddingBudget({
      totalTargetBudgetInr: 2500000,
      expectedGuestCount: 400,
      eventsCount: 3,
    });

    expect(report.totalBudgetInr).toBe(2500000);
    expect(report.guestCount).toBe(400);
    expect(report.costPerGuestInr).toBe(6250);
    expect(report.budgetTierClassification).toBe("Premium-Grand");

    // 7% buffer reserved = ₹1,75,000
    expect(report.emergencyContingencyBufferInr).toBe(175000);
    expect(report.spendableBudgetInr).toBe(2325000);

    // Check Venue & Catering has highest share
    const catering = report.allocations.find((a) => a.category.includes("Catering"));
    expect(catering?.allocatedAmountInr).toBeGreaterThan(850000);

    // Check Gold & Jewelry allocation
    const gold = report.allocations.find((a) => a.category.includes("Jewelry"));
    expect(gold?.allocatedAmountInr).toBeGreaterThan(500000);
  });

  it("handles luxury destination weddings with ₹60 Lakhs budget", () => {
    const report = calculateWeddingBudget({
      totalTargetBudgetInr: 6000000,
      expectedGuestCount: 200,
    });

    expect(report.budgetTierClassification).toBe("Luxury-Destination");
    expect(report.costPerGuestInr).toBe(30000);
  });
});

