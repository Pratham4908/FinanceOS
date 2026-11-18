import { calculateSection80laExemption } from '../lib/section80laGiftCityRules';

describe('Feature 334: Section 80LA IFSC GIFT City 100% Tax Holiday Engine', () => {
  it('approves 100% deduction for registered IFSC aircraft leasing unit with Form 10CCF', () => {
    const res = calculateSection80laExemption({
      isRegisteredWithIfsca: true,
      businessActivity: 'AIRCRAFT_OR_SHIP_LEASING',
      yearsSinceIfscaRegistration: 3, // Year 3 of 15
      isYearWithinChosen10YearBlock: true,
      hasFurnishedForm10CcfAudit: true,
      netIncomeFromIfscOperations: 50000000, // ₹5 Crores
      grossTotalIncome: 50000000,
      isMatApplicable: true,
    });

    expect(res.isEligible).toBe(true);
    expect(res.deductibleAmount).toBe(50000000);
    expect(res.taxableIncomeRemaining).toBe(0);
    expect(res.matRateApplicablePercent).toBe(9); // 9% concessional MAT
    expect(res.estimatedConcessionalMat).toBe(Math.round(50000000 * 0.09 * 1.04));
  });

  it('rejects claim if mandatory Form 10CCF audit report is missing', () => {
    const res = calculateSection80laExemption({
      isRegisteredWithIfsca: true,
      businessActivity: 'OFFSHORE_BANKING_UNIT',
      yearsSinceIfscaRegistration: 2,
      isYearWithinChosen10YearBlock: true,
      hasFurnishedForm10CcfAudit: false, // Missing audit
      netIncomeFromIfscOperations: 20000000,
      grossTotalIncome: 20000000,
      isMatApplicable: true,
    });

    expect(res.isEligible).toBe(false);
    expect(res.deductibleAmount).toBe(0);
    expect(res.disqualificationReason).toContain('Form 10CCF');
  });

  it('disqualifies domestic non-IFSC branch', () => {
    const res = calculateSection80laExemption({
      isRegisteredWithIfsca: false,
      businessActivity: 'DOMESTIC_NON_IFSC_BRANCH',
      yearsSinceIfscaRegistration: 1,
      isYearWithinChosen10YearBlock: true,
      hasFurnishedForm10CcfAudit: true,
      netIncomeFromIfscOperations: 10000000,
      grossTotalIncome: 10000000,
      isMatApplicable: false,
    });

    expect(res.isEligible).toBe(false);
    expect(res.disqualificationReason).toContain('strictly to IFSC units');
  });

  it('rejects claim beyond 15-year statutory horizon', () => {
    const res = calculateSection80laExemption({
      isRegisteredWithIfsca: true,
      businessActivity: 'AIF_FUND_MANAGEMENT',
      yearsSinceIfscaRegistration: 16, // > 15 years
      isYearWithinChosen10YearBlock: true,
      hasFurnishedForm10CcfAudit: true,
      netIncomeFromIfscOperations: 30000000,
      grossTotalIncome: 30000000,
      isMatApplicable: true,
    });

    expect(res.isEligible).toBe(false);
    expect(res.disqualificationReason).toContain('15-year statutory window');
  });
});
