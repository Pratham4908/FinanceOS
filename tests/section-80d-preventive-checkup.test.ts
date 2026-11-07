import { calculateSection80dPreventiveCheckup } from '../lib/section80dPreventiveCheckup';

describe('Feature 239: Section 80D Preventive Health Check-Up ₹5,000 Sub-Limit', () => {
  it('should enforce aggregate ₹5,000 cap on preventive check-ups across self and parents', () => {
    const res = calculateSection80dPreventiveCheckup({
      selfFamilyInsurancePremiumNonCash: 22000,
      parentsInsurancePremiumNonCash: 45000,
      preventiveCheckupSelfFamilyAmount: 4000,
      preventiveCheckupParentsAmount: 3000, // Total 7,000 requested
      isSelfSeniorCitizen: false, // 25,000 cap
      areParentsSeniorCitizens: true, // 50,000 cap
      taxRegime: 'OLD_TAX_REGIME',
      taxpayerSlabRatePercent: 30,
    });

    expect(res.isEligibleUnderRegime).toBe(true);
    expect(res.statutoryPreventiveMaxCap).toBe(5000);
    expect(res.approvedPreventiveDeduction).toBe(5000); // Capped to 5k
    expect(res.unutilizedPreventiveAmount).toBe(2000);

    // Self: 22k premium + 4k preventive = 26k, capped at 25k limit
    expect(res.selfFamilyTotalDeductionApproved).toBe(25000);

    // Parents: 45k premium + 1k preventive = 46k (within 50k limit)
    expect(res.parentsTotalDeductionApproved).toBe(46000);

    expect(res.combinedTotalSection80dDeduction).toBe(71000);
    expect(res.overallSection80dLimitPossible).toBe(75000);
  });

  it('should disallow deductions under New Tax Regime', () => {
    const res = calculateSection80dPreventiveCheckup({
      selfFamilyInsurancePremiumNonCash: 20000,
      parentsInsurancePremiumNonCash: 25000,
      preventiveCheckupSelfFamilyAmount: 5000,
      preventiveCheckupParentsAmount: 0,
      isSelfSeniorCitizen: false,
      areParentsSeniorCitizens: false,
      taxRegime: 'NEW_TAX_REGIME',
    });

    expect(res.isEligibleUnderRegime).toBe(false);
    expect(res.combinedTotalSection80dDeduction).toBe(0);
    expect(res.approvedPreventiveDeduction).toBe(0);
  });
});

