import { evaluateCardLoungeEligibility } from "../lib/cardLoungeSpendTracker";

describe("Credit Card Lounge Access Minimum Spend Tracker", () => {
  it("calculates remaining spend and guest fees avoided when unlocked", () => {
    const report = evaluateCardLoungeEligibility({
      cardRule: {
        cardName: "HDFC Regalia Gold",
        quarterlySpendThresholdInr: 50000,
        complimentaryVisitsPerQuarter: 3,
        guestFeePayableIfThresholdMissedInr: 1500,
      },
      currentQuarterSpendSoFarInr: 38000,
      plannedLoungeVisitsThisQuarter: 2,
    });

    expect(report.isLoungeUnlocked).toBe(false);
    expect(report.remainingSpendToUnlockLoungeInr).toBe(12000);
    expect(report.spendProgressPct).toBe(76);
    expect(report.complimentaryVisitsAvailable).toBe(0);
  });

  it("unlocks free visits and calculates guest savings when threshold is met", () => {
    const report = evaluateCardLoungeEligibility({
      cardRule: {
        cardName: "ICICI Sapphiro",
        quarterlySpendThresholdInr: 35000,
        complimentaryVisitsPerQuarter: 4,
        guestFeePayableIfThresholdMissedInr: 1800,
      },
      currentQuarterSpendSoFarInr: 42000,
      plannedLoungeVisitsThisQuarter: 2,
    });

    expect(report.isLoungeUnlocked).toBe(true);
    expect(report.remainingSpendToUnlockLoungeInr).toBe(0);
    expect(report.complimentaryVisitsAvailable).toBe(4);
    expect(report.guestFeesAvoidedInr).toBe(3600); // 2 visits * 1,800
  });
});

