import {
  computeSubscriptionSummary,
  getDaysUntilRenewal,
  toggleFlagCancelSubscription,
  DEFAULT_SUBSCRIPTIONS,
} from "../lib/subscriptionTracker";

describe("Feature 32: Subscription Tracker & Auto-Debit Sentinel", () => {
  it("calculates total monthly commitment across active subscriptions", () => {
    const summary = computeSubscriptionSummary(DEFAULT_SUBSCRIPTIONS, 10);
    expect(summary.totalMonthlyCommitment).toBeGreaterThan(3000);
    expect(summary.totalYearlyProjected).toBe(summary.totalMonthlyCommitment * 12);
    expect(summary.activeCount).toBe(DEFAULT_SUBSCRIPTIONS.length);
  });

  it("calculates renewal days remaining accurately", () => {
    // Current day 10, renewal on day 15 -> 5 days left
    expect(getDaysUntilRenewal(15, 10)).toBe(5);

    // Current day 20, renewal on day 5 -> next month -> 30 - 20 + 5 = 15 days left
    expect(getDaysUntilRenewal(5, 20)).toBe(15);

    // Current day 10, renewal on day 10 -> 0 days left (today)
    expect(getDaysUntilRenewal(10, 10)).toBe(0);
  });

  it("toggles cancellation flag and updates active commitment", () => {
    const subToCancel = DEFAULT_SUBSCRIPTIONS[0];
    const updated = toggleFlagCancelSubscription(DEFAULT_SUBSCRIPTIONS, subToCancel.id);

    const flagged = updated.find((s) => s.id === subToCancel.id);
    expect(flagged?.status).toBe("flagged_cancel");

    const newSummary = computeSubscriptionSummary(updated, 10);
    expect(newSummary.totalMonthlyCommitment).toBe(
      computeSubscriptionSummary(DEFAULT_SUBSCRIPTIONS, 10).totalMonthlyCommitment - subToCancel.cost
    );
  });
});

