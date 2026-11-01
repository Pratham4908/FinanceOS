import { calculateNpsProjections } from "../lib/npsSimulator";

describe("Feature 51: National Pension System (NPS) Tier-1 Simulator", () => {
  it("computes 60:40 lump-sum vs annuity split and monthly pension correctly", () => {
    const params = {
      currentAge: 25,
      monthlyContribution: 5000,
      expectedAnnualReturnPct: 10,
      annuityPercentAtSixty: 40, // 40% annuity, 60% lump-sum
      expectedAnnuityRatePct: 6.5,
    };

    const report = calculateNpsProjections(params);

    // 35 years of ₹5,000/mo @ 10% compounds to ~₹1.9 Crores!
    expect(report.totalMaturityCorpus).toBeGreaterThan(15000000);
    expect(report.taxFreeLumpSumAtSixty).toBeGreaterThan(report.annuityCorpus);
    expect(report.monthlyPensionForLife).toBeGreaterThan(30000);
    // 80CCD(1B) max tax saved is ₹15,600/year
    expect(report.annualTaxSaved80Ccd).toBe(15600);
  });

  it("handles minimum 40% annuity enforcement", () => {
    const params = {
      currentAge: 40,
      monthlyContribution: 4000,
      expectedAnnualReturnPct: 9,
      annuityPercentAtSixty: 20, // requested 20% should be clamped to 40%
      expectedAnnuityRatePct: 6,
    };

    const report = calculateNpsProjections(params);
    expect(report.annuityCorpus).toBeCloseTo(report.totalMaturityCorpus * 0.4, -2);
  });
});

