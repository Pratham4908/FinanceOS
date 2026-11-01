import { calculateP2pArbitrage, RBI_P2P_MAX_CAP } from "../lib/p2pLendingArbitrage";

describe("Peer-to-Peer (P2P) Lending Arbitrage & NPA Provisioning", () => {
  it("provisions for 2.5% NPA defaults and slab taxation accurately", () => {
    const report = calculateP2pArbitrage({
      investedPrincipalInr: 500000, // 5 Lakhs
      advertisedGrossInterestRatePct: 12.0,
      historicalNpaDefaultRatePct: 2.5,
      platformManagementFeePct: 1.0,
      investorTaxSlabRatePct: 30,
    });

    expect(report.grossInterestEarnedInr).toBe(60000); // 12% of 5L
    expect(report.npaDefaultLossInr).toBe(12500); // 2.5% of 5L
    expect(report.platformFeeInr).toBe(5000); // 1.0%
    expect(report.preTaxNetReturnInr).toBe(42500); // 60k - 12.5k - 5k = 42.5k
    expect(report.preTaxNetReturnPct).toBe(8.5);
    expect(report.rbiCapAdherenceStatus).toBe("Compliant (<= ₹50L)");
  });

  it("flags RBI statutory cap violation when principal exceeds ₹50 Lakhs", () => {
    const report = calculateP2pArbitrage({
      investedPrincipalInr: 6000000,
      advertisedGrossInterestRatePct: 11.0,
    });

    expect(report.rbiCapAdherenceStatus).toBe("Violation (> ₹50L)");
  });
});

