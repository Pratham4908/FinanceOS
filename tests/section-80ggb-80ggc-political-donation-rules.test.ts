import { calculatePoliticalDonationDeduction } from '../lib/section80ggb80ggcPoliticalDonationRules';

describe('Feature 322: Section 80GGB & 80GGC Political Donation Engine', () => {
  it('allows 100% deduction under Section 80GGC for individual digital donation to registered political party', () => {
    const res = calculatePoliticalDonationDeduction({
      contributorEntity: 'INDIVIDUAL',
      recipientType: 'REGISTERED_POLITICAL_PARTY_SEC_29A',
      donationAmount: 100000,
      paymentMode: 'UPI_ONLINE_BANKING',
      grossTotalIncome: 1800000,
    });

    expect(res.isEligible).toBe(true);
    expect(res.governingSection).toBe('80GGC');
    expect(res.deductibleAmount).toBe(100000);
    expect(res.taxSavedAt30Percent).toBe(Math.round(100000 * 0.312));
    expect(res.isCashViolation).toBe(false);
  });

  it('strictly bars any cash donation from deduction under Section 80GGB/80GGC provisos', () => {
    const res = calculatePoliticalDonationDeduction({
      contributorEntity: 'INDIVIDUAL',
      recipientType: 'REGISTERED_POLITICAL_PARTY_SEC_29A',
      donationAmount: 5000,
      paymentMode: 'CASH',
      grossTotalIncome: 1000000,
    });

    expect(res.isEligible).toBe(false);
    expect(res.isCashViolation).toBe(true);
    expect(res.deductibleAmount).toBe(0);
  });

  it('applies Section 80GGB for eligible Indian companies with >= 3 years existence', () => {
    const res = calculatePoliticalDonationDeduction({
      contributorEntity: 'INDIAN_COMPANY',
      companyYearsInExistence: 5,
      recipientType: 'APPROVED_ELECTORAL_TRUST',
      donationAmount: 5000000,
      paymentMode: 'NEFT_RTGS',
      grossTotalIncome: 20000000,
    });

    expect(res.isEligible).toBe(true);
    expect(res.governingSection).toBe('80GGB');
    expect(res.deductibleAmount).toBe(5000000);
  });

  it('disqualifies new Indian company (< 3 years) under Section 182 Companies Act', () => {
    const res = calculatePoliticalDonationDeduction({
      contributorEntity: 'INDIAN_COMPANY',
      companyYearsInExistence: 2,
      recipientType: 'APPROVED_ELECTORAL_TRUST',
      donationAmount: 200000,
      paymentMode: 'ACCOUNT_PAYEE_CHEQUE',
      grossTotalIncome: 5000000,
    });

    expect(res.isEligible).toBe(false);
    expect(res.disqualificationReason).toContain('less than 3 financial years');
  });

  it('disqualifies government companies and local authorities', () => {
    const res = calculatePoliticalDonationDeduction({
      contributorEntity: 'GOVERNMENT_COMPANY',
      recipientType: 'REGISTERED_POLITICAL_PARTY_SEC_29A',
      donationAmount: 500000,
      paymentMode: 'NEFT_RTGS',
      grossTotalIncome: 10000000,
    });

    expect(res.isEligible).toBe(false);
    expect(res.disqualificationReason).toContain('statutorily barred');
  });
});
