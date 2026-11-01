import {
  calculateNewRegimeTax,
  calculateOldRegimeTax,
  compareTaxRegimes,
} from "../lib/taxCalculator";

describe("Feature 36: Smart Income Tax Bracket & Old vs New Regime Comparator", () => {
  it("computes 0 tax under New Regime for gross income up to 7.75 Lakhs due to standard deduction and 87A rebate", () => {
    // 7.75 Lakhs gross - 75k standard deduction = 7.00 Lakhs net -> 0 tax u/s 87A
    const result = calculateNewRegimeTax(775000);
    expect(result.netTaxableIncome).toBe(700000);
    expect(result.totalTaxPayable).toBe(0);
    expect(result.monthlyTakeHome).toBe(Math.round(775000 / 12));
  });

  it("calculates New Regime tax accurately for 15 Lakhs gross income", () => {
    // Gross: 15,00,000 - 75,000 std ded = 14,25,000 taxable
    // 0-3L: Nil
    // 3L-7L (4L @ 5%): 20,000
    // 7L-10L (3L @ 10%): 30,000
    // 10L-12L (2L @ 15%): 30,000
    // 12L-14.25L (2.25L @ 20%): 45,000
    // Tax before cess = 1,25,000 + 4% cess (5,000) = 1,30,000
    const result = calculateNewRegimeTax(1500000);
    expect(result.taxBeforeCess).toBe(125000);
    expect(result.cess).toBe(5000);
    expect(result.totalTaxPayable).toBe(130000);
    expect(result.effectiveTaxRate).toBe(8.7);
  });

  it("compares regimes and recommends New Regime when exemptions are moderate", () => {
    const comp = compareTaxRegimes(1500000, {
      section80C: 150000,
      section80D: 25000,
      hraExemption: 120000,
    });

    expect(comp.recommendedRegime).toBe("new");
    expect(comp.annualTaxDifference).toBeGreaterThan(0);
    expect(comp.verdictNote).toContain("New Regime saves");
  });

  it("recommends Old Regime when high home loan and HRA deductions exceed threshold", () => {
    const comp = compareTaxRegimes(1200000, {
      section80C: 150000,
      section80D: 50000,
      hraExemption: 250000,
      homeLoanInterest80EEA: 200000,
      nps80CCD1B: 50000,
    });

    // Total deductions = 700k + 50k std ded = 750k -> Taxable = 4.5L -> 0 tax under old regime!
    expect(comp.oldRegime.totalTaxPayable).toBe(0);
    expect(comp.recommendedRegime).toBe("old");
  });
});

