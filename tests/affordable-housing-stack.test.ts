import { calculateAffordableHousingStack, COMBINED_STACK_MAX_INR } from '../lib/affordableHousingStack';

describe('calculateAffordableHousingStack (Feature 149)', () => {
  it('allows full combined ₹3,50,000 double-stack when interest is ₹3,80,000 on affordable home', () => {
    const report = calculateAffordableHousingStack({
      actualAnnualInterestPaidInr: 380000,
      stampDutyPropertyValueInr: 4200000, // <= 45L
      isFirstTimeHomeBuyer: true,
      taxSlabRatePct: 30,
    });

    expect(report.isEligibleForStack).toBe(true);
    expect(report.section24bDeductionInr).toBe(200000);
    expect(report.section80eeaDeductionInr).toBe(150000);
    expect(report.totalCombinedDeductionInr).toBe(COMBINED_STACK_MAX_INR); // 3.5 Lakhs
    expect(report.annualTaxSavedInr).toBe(Math.round(350000 * 0.312)); // ₹1,09,200 saved!
    expect(report.unclaimedInterestInr).toBe(30000);
    expect(report.statutoryGuidance).toContain('DOUBLE-STACK ACTIVE');
  });

  it('restricts deduction to Section 24(b) when property value exceeds ₹45 Lakhs', () => {
    const report = calculateAffordableHousingStack({
      actualAnnualInterestPaidInr: 300000,
      stampDutyPropertyValueInr: 6500000, // > 45L
      isFirstTimeHomeBuyer: true,
    });

    expect(report.section24bDeductionInr).toBe(200000);
    expect(report.section80eeaDeductionInr).toBe(0);
    expect(report.totalCombinedDeductionInr).toBe(200000);
    expect(report.statutoryGuidance).toContain('exceeds Section 80EEA affordable ceiling');
  });
});
