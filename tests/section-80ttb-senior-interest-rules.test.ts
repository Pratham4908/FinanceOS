import { calculateSection80ttbOr80tta } from '../lib/section80ttbSeniorInterestRules';

describe('Feature 318: Senior Citizen Section 80TTB ₹50,000 Interest Shelter', () => {
  it('grants up to ₹50,000 deduction for resident senior citizen across savings, FDs, and post office', () => {
    const res = calculateSection80ttbOr80tta({
      ageYears: 65,
      isResident: true,
      breakdown: {
        bankSavingsInterest: 12000,
        bankFdRdInterest: 30000,
        coopBankInterest: 10000,
        postOfficeInterest: 15000,
        corporateNbfcInterest: 0,
      },
      taxSlabRate: 0.3,
    });

    expect(res.isSeniorCitizen).toBe(true);
    expect(res.sectionApplied).toBe('80TTB');
    expect(res.eligibleInterestIncome).toBe(67000);
    expect(res.deductibleAmount).toBe(50000);
    expect(res.taxableInterestRemaining).toBe(17000);
    expect(res.tdsThreshold194a).toBe(50000);
  });

  it('excludes NBFC/corporate deposit interest from 80TTB deduction', () => {
    const res = calculateSection80ttbOr80tta({
      ageYears: 72,
      isResident: true,
      breakdown: {
        bankSavingsInterest: 5000,
        bankFdRdInterest: 20000,
        coopBankInterest: 0,
        postOfficeInterest: 0,
        corporateNbfcInterest: 40000,
      },
      taxSlabRate: 0.2,
    });

    expect(res.eligibleInterestIncome).toBe(25000);
    expect(res.ineligibleInterestIncome).toBe(40000);
    expect(res.deductibleAmount).toBe(25000);
    expect(res.taxableInterestRemaining).toBe(40000);
  });

  it('restricts non-senior citizen to Section 80TTA (max ₹10k, savings accounts only)', () => {
    const res = calculateSection80ttbOr80tta({
      ageYears: 45,
      isResident: true,
      breakdown: {
        bankSavingsInterest: 18000,
        bankFdRdInterest: 85000,
        coopBankInterest: 0,
        postOfficeInterest: 0,
        corporateNbfcInterest: 0,
      },
      taxSlabRate: 0.3,
    });

    expect(res.isSeniorCitizen).toBe(false);
    expect(res.sectionApplied).toBe('80TTA');
    expect(res.deductibleAmount).toBe(10000);
    expect(res.taxableInterestRemaining).toBe(93000);
    expect(res.tdsThreshold194a).toBe(40000);
  });

  it('evaluates non-resident senior citizen under Section 80TTA', () => {
    const res = calculateSection80ttbOr80tta({
      ageYears: 68,
      isResident: false,
      breakdown: {
        bankSavingsInterest: 8000,
        bankFdRdInterest: 60000,
        coopBankInterest: 0,
        postOfficeInterest: 0,
        corporateNbfcInterest: 0,
      },
      taxSlabRate: 0.3,
    });

    expect(res.isSeniorCitizen).toBe(false);
    expect(res.sectionApplied).toBe('80TTA');
    expect(res.deductibleAmount).toBe(8000);
  });
});
