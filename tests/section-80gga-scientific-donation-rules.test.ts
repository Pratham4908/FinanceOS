import { calculateSection80ggaDeduction } from '../lib/section80ggaScientificDonationRules';

describe('Feature 316: Section 80GGA Scientific & Rural Donation Engine', () => {
  it('approves 100% deduction for non-business taxpayer via electronic clearing', () => {
    const res = calculateSection80ggaDeduction({
      hasBusinessIncome: false,
      institutionCategory: 'SCIENTIFIC_RESEARCH',
      institutionName: 'Tata Institute of Fundamental Research',
      isApprovalValidAtDonationTime: true,
      donationAmount: 50000,
      paymentMode: 'ELECTRONIC_CLEARING',
      grossTotalIncome: 1200000,
    });

    expect(res.isEligible).toBe(true);
    expect(res.deductibleAmount).toBe(50000);
    expect(res.taxSavedAt30Percent).toBe(Math.round(50000 * 0.312));
    expect(res.cashCapViolation).toBe(false);
  });

  it('strictly disqualifies taxpayers who have business income (PGBP)', () => {
    const res = calculateSection80ggaDeduction({
      hasBusinessIncome: true,
      institutionCategory: 'RURAL_DEVELOPMENT_PROGRAM',
      institutionName: 'National Rural Development Fund',
      isApprovalValidAtDonationTime: true,
      donationAmount: 25000,
      paymentMode: 'UPI_NETBANKING',
      grossTotalIncome: 1500000,
    });

    expect(res.isEligible).toBe(false);
    expect(res.deductibleAmount).toBe(0);
    expect(res.disqualificationReason).toContain('PGBP');
  });

  it('rejects cash donations exceeding statutory ₹2,000 ceiling under 80GGA(2A)', () => {
    const res = calculateSection80ggaDeduction({
      hasBusinessIncome: false,
      institutionCategory: 'NATIONAL_URBAN_POVERTY_FUND',
      institutionName: 'Urban Poverty Alleviation Trust',
      isApprovalValidAtDonationTime: true,
      donationAmount: 2001,
      paymentMode: 'CASH',
      grossTotalIncome: 800000,
    });

    expect(res.isEligible).toBe(false);
    expect(res.cashCapViolation).toBe(true);
    expect(res.deductibleAmount).toBe(0);
  });

  it('allows cash donations up to ₹2,000', () => {
    const res = calculateSection80ggaDeduction({
      hasBusinessIncome: false,
      institutionCategory: 'CONSERVATION_NATURAL_RESOURCES',
      institutionName: 'Ecology Research Lab',
      isApprovalValidAtDonationTime: true,
      donationAmount: 2000,
      paymentMode: 'CASH',
      grossTotalIncome: 600000,
    });

    expect(res.isEligible).toBe(true);
    expect(res.deductibleAmount).toBe(2000);
    expect(res.cashCapViolation).toBe(false);
  });

  it('caps deduction at Gross Total Income', () => {
    const res = calculateSection80ggaDeduction({
      hasBusinessIncome: false,
      institutionCategory: 'SCIENTIFIC_RESEARCH',
      institutionName: 'BioTech Foundation',
      isApprovalValidAtDonationTime: true,
      donationAmount: 500000,
      paymentMode: 'CHEQUE',
      grossTotalIncome: 300000,
    });

    expect(res.isEligible).toBe(true);
    expect(res.deductibleAmount).toBe(300000);
  });
});
