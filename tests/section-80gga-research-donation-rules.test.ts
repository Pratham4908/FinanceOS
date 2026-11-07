import { evaluateSection80ggaDonation } from '../lib/section80ggaResearchDonationRules';

describe('Feature 273: Section 80GGA Research Donation Rules', () => {
  it('approves 100% deduction for non-business assessee paying via banking channels in Old Regime', () => {
    const res = evaluateSection80ggaDonation({
      donationAmount: 100000,
      isApprovedResearchInstitutionOrFund: true,
      paymentMode: 'BANKING_CHANNELS_CHEQUE_UPI_NEFT',
      hasIncomeFromBusinessOrProfessionPgbp: false,
      taxRegime: 'OLD_TAX_REGIME',
      taxpayerMarginalRatePercent: 30,
    });

    expect(res.isEligibleUnderSection80gga).toBe(true);
    expect(res.approvedDeductionAmount).toBe(100000);
    expect(res.taxSavedEstimate).toBe(31200);
    expect(res.ineligibilityReason).toBeNull();
  });

  it('rejects deduction if assessee has business income or pays cash above ₹2,000', () => {
    const resBusiness = evaluateSection80ggaDonation({
      donationAmount: 50000,
      isApprovedResearchInstitutionOrFund: true,
      paymentMode: 'BANKING_CHANNELS_CHEQUE_UPI_NEFT',
      hasIncomeFromBusinessOrProfessionPgbp: true,
      taxRegime: 'OLD_TAX_REGIME',
    });
    expect(resBusiness.isEligibleUnderSection80gga).toBe(false);
    expect(resBusiness.ineligibilityReason).toContain('Profits and Gains of Business');

    const resCash = evaluateSection80ggaDonation({
      donationAmount: 5000,
      isApprovedResearchInstitutionOrFund: true,
      paymentMode: 'CASH',
      hasIncomeFromBusinessOrProfessionPgbp: false,
      taxRegime: 'OLD_TAX_REGIME',
    });
    expect(resCash.isEligibleUnderSection80gga).toBe(false);
    expect(resCash.ineligibilityReason).toContain('Cash Restriction');
  });
});

