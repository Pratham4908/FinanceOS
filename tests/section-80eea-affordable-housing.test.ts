import { calculateSection80eeaHousingDeduction } from '../lib/section80eeaAffordableHousing';

describe('Feature 235: Section 80EEA Affordable Housing Home Loan Interest Stack', () => {
  it('should stack ₹2L under Sec 24(b) and ₹1.5L under Sec 80EEA for total ₹3.5L deduction', () => {
    const res = calculateSection80eeaHousingDeduction({
      loanSanctionDateIso: '2021-06-15',
      stampDutyValueOfProperty: 4200000,
      isFirstTimeHomebuyer: true,
      isEligibleForSection80ee: false,
      totalAnnualHomeLoanInterestPaid: 380000,
      taxRegime: 'OLD_TAX_REGIME',
      taxpayerSlabRatePercent: 30,
    });

    expect(res.isSection80eeaEligible).toBe(true);
    expect(res.section24bDeductionClaimed).toBe(200000);
    expect(res.section80eeaDeductionClaimed).toBe(150000);
    expect(res.totalCombinedInterestDeduction).toBe(350000);
    expect(res.unutilizedInterest).toBe(30000);
    expect(res.taxSavedEstimateCombined).toBe(Math.round(350000 * 0.312));
  });

  it('should reject Section 80EEA if stamp duty value exceeds ₹45 Lakhs', () => {
    const res = calculateSection80eeaHousingDeduction({
      loanSanctionDateIso: '2021-01-10',
      stampDutyValueOfProperty: 5200000, // > 45L
      isFirstTimeHomebuyer: true,
      isEligibleForSection80ee: false,
      totalAnnualHomeLoanInterestPaid: 300000,
      taxRegime: 'OLD_TAX_REGIME',
    });

    expect(res.isSection80eeaEligible).toBe(false);
    expect(res.section24bDeductionClaimed).toBe(200000);
    expect(res.section80eeaDeductionClaimed).toBe(0);
    expect(res.totalCombinedInterestDeduction).toBe(200000);
  });
});

