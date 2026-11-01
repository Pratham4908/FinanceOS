import { calculateNpsTier1Section80ccd1b, SEC_80CCD_1B_MAX_CAP_INR } from '../lib/npsTier1Section80ccd1b';

describe('NPS Tier-1 Section 80CCD(1B) Engine', () => {
  it('calculates ₹50,000 tax deduction, 60% tax-free lump sum exit, and 40% annuity', () => {
    const report = calculateNpsTier1Section80ccd1b({
      annualContributionInr: 50000,
      currentAgeYears: 30,
      retirementAgeYears: 60,
      expectedAnnualReturnPct: 10.0,
      taxSlabRatePct: 30,
    });

    expect(report.eligible80ccd1bDeductionInr).toBe(SEC_80CCD_1B_MAX_CAP_INR);
    expect(report.annualTaxSavedInr).toBe(Math.round(50000 * 0.30 * 1.04)); // 15,600
    expect(report.projectedRetirementCorpusAt60Inr).toBeGreaterThan(8000000); // Expect > 80 Lakhs
    expect(report.taxFreeLumpSum60PctInr).toBe(Math.round(report.projectedRetirementCorpusAt60Inr * 0.60));
    expect(report.mandatoryAnnuity40PctInr).toBe(Math.round(report.projectedRetirementCorpusAt60Inr * 0.40));
    expect(report.estimatedMonthlyPensionAt60Inr).toBeGreaterThan(15000);
  });
});
