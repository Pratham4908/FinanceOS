import { evaluateSsyNriStatusConversion } from "../lib/ssyNriStatusConversion";

describe("SSY NRI Status Loss & Deemed Closure Rules (Feature 219)", () => {
  it("should keep account active with full 8.2% yield if Indian resident status is maintained", () => {
    const res = evaluateSsyNriStatusConversion({
      currentAccountBalance: 1000000,
      hasGirlOrGuardianBecomeNriOrChangedCitizenship: false,
      monthsSinceStatusChange: 12,
    });
    expect(res.isAccountDeemedClosed).toBe(false);
    expect(res.isStatusCompliant).toBe(true);
    expect(res.effectiveInterestRatePercent).toBe(8.2);
    expect(res.forfeitedInterestAmount).toBe(0);
  });

  it("should downgrade yield to POSA rate (4.0%) and mandate deemed closure on acquiring NRI status", () => {
    // 10 Lakhs balance, 12 months after NRI status
    // POSA interest = 10L * 4% * 1 yr = 40,000
    // SSY interest would be 82,000. Forfeited = 42,000
    const res = evaluateSsyNriStatusConversion({
      currentAccountBalance: 1000000,
      hasGirlOrGuardianBecomeNriOrChangedCitizenship: true,
      monthsSinceStatusChange: 12,
    });
    expect(res.isAccountDeemedClosed).toBe(true);
    expect(res.effectiveInterestRatePercent).toBe(4.0);
    expect(res.interestAccruedPostChange).toBe(40000);
    expect(res.forfeitedInterestAmount).toBe(42000);
    expect(res.finalRedeemableAmount).toBe(1040000);
    expect(res.actionRequired).toContain("STATUTORY CLOSURE REQUIRED");
  });
});

