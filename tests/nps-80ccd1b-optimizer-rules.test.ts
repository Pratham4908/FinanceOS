import {
  calculateNps80ccd1bAllocation,
  SEC_80C_STATUTORY_CAP,
  SEC_80CCD1B_STATUTORY_CAP,
  MAX_COMBINED_SHELTER,
} from "../lib/nps80ccd1bOptimizerRules";

describe("Feature 286: Section 80C vs 80CCD(1B) Tier 1 NPS Allocation Optimizer", () => {
  it("should correctly optimize when user has ₹1.5L in 80C and ₹50k in NPS", () => {
    const res = calculateNps80ccd1bAllocation({
      npsTier1Contribution: 50000,
      other80cInvestments: 150000,
      marginalTaxBracketPercent: 30,
      cessPercent: 4,
    });

    expect(res.optimized.claimed80C).toBe(150000);
    expect(res.optimized.claimed80CCD1B).toBe(50000);
    expect(res.optimized.totalDeduction).toBe(200000);
    expect(res.optimized.wasted80CInvestments).toBe(0);

    // In unoptimized scenario, ₹50k NPS was dumped into 80C first, leaving only ₹100k room for other 80C,
    // so ₹50k other 80C was wasted!
    expect(res.unoptimized.totalDeduction).toBe(150000);
    expect(res.unoptimized.wasted80CInvestments).toBe(50000);

    // Additional deduction unlocked is ₹50,000
    expect(res.additionalDeductionUnlocked).toBe(50000);
    expect(res.additionalTaxSaved).toBe(Math.round(50000 * 0.312)); // 31.2% tax rate
  });

  it("should handle partial NPS contributions below ₹50,000", () => {
    const res = calculateNps80ccd1bAllocation({
      npsTier1Contribution: 30000,
      other80cInvestments: 120000,
      marginalTaxBracketPercent: 20,
    });

    expect(res.optimized.claimed80CCD1B).toBe(30000);
    expect(res.optimized.remaining80CCD1BRoom).toBe(20000);
    expect(res.optimized.claimed80C).toBe(120000);
    expect(res.optimized.remaining80CRoom).toBe(30000);
    expect(res.optimized.totalDeduction).toBe(150000);
  });

  it("should handle excess NPS contribution over ₹50,000 spilling into 80C", () => {
    const res = calculateNps80ccd1bAllocation({
      npsTier1Contribution: 70000, // ₹50k to 80CCD1B, ₹20k spills to 80C
      other80cInvestments: 100000, // ₹100k in 80C
      marginalTaxBracketPercent: 30,
    });

    expect(res.optimized.claimed80CCD1B).toBe(50000);
    expect(res.optimized.claimed80C).toBe(120000); // 100k + 20k spillover
    expect(res.optimized.totalDeduction).toBe(170000);
    expect(res.optimized.remaining80CRoom).toBe(30000);
  });
});

