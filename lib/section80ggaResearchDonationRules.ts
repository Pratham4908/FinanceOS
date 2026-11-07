/**
 * Feature 273: Section 80GGA 100% Tax Deduction for Scientific Research & Rural Development Donations
 * Reference: Section 80GGA of Income Tax Act 1961, Section 80GGA(2A) cash limit, Section 35(1)(ii)/(iii).
 */

export interface Section80ggaInput {
  donationAmount: number; // e.g. ₹50,000
  isApprovedResearchInstitutionOrFund: boolean;
  paymentMode: 'CASH' | 'BANKING_CHANNELS_CHEQUE_UPI_NEFT';
  hasIncomeFromBusinessOrProfessionPgbp: boolean; // Must be false!
  taxRegime: 'OLD_TAX_REGIME' | 'NEW_TAX_REGIME'; // Old Regime only
  taxpayerMarginalRatePercent?: number; // e.g. 30%
}

export interface Section80ggaResult {
  isEligibleUnderSection80gga: boolean;
  approvedDeductionAmount: number; // 100% of donation
  taxSavedEstimate: number;
  ineligibilityReason: string | null;
  complianceGuidance: string;
}

const CASH_DONATION_MAX_LIMIT = 2000; // ₹2,000 under Section 80GGA(2A)

export function evaluateSection80ggaDonation(input: Section80ggaInput): Section80ggaResult {
  const {
    donationAmount,
    isApprovedResearchInstitutionOrFund,
    paymentMode,
    hasIncomeFromBusinessOrProfessionPgbp,
    taxRegime,
    taxpayerMarginalRatePercent = 30,
  } = input;

  if (taxRegime === 'NEW_TAX_REGIME') {
    return {
      isEligibleUnderSection80gga: false,
      approvedDeductionAmount: 0,
      taxSavedEstimate: 0,
      ineligibilityReason:
        'Section 80GGA deduction is not available under the New Tax Regime (Section 115BAC).',
      complianceGuidance:
        'Switch to Old Tax Regime if claiming significant scientific research / rural development donations.',
    };
  }

  // Bar on taxpayers with business/profession income
  if (hasIncomeFromBusinessOrProfessionPgbp) {
    return {
      isEligibleUnderSection80gga: false,
      approvedDeductionAmount: 0,
      taxSavedEstimate: 0,
      ineligibilityReason:
        'Section 80GGA(1) Statutory Bar: Deduction is NOT available to any assessee whose gross total income includes income chargeable under "Profits and Gains of Business or Profession".',
      complianceGuidance:
        'Business taxpayers must claim scientific research expenditures under Section 35(1)(ii)/(iii) instead of Section 80GGA.',
    };
  }

  if (!isApprovedResearchInstitutionOrFund) {
    return {
      isEligibleUnderSection80gga: false,
      approvedDeductionAmount: 0,
      taxSavedEstimate: 0,
      ineligibilityReason:
        'Donee institution is not approved under Section 35(1)(ii)/(iii) or Section 35CCA.',
      complianceGuidance:
        'Verify that the research association or university has valid valid approval notification on the Income Tax portal.',
    };
  }

  // Cash limit check under Section 80GGA(2A)
  if (paymentMode === 'CASH' && donationAmount > CASH_DONATION_MAX_LIMIT) {
    return {
      isEligibleUnderSection80gga: false,
      approvedDeductionAmount: 0,
      taxSavedEstimate: 0,
      ineligibilityReason: `Section 80GGA(2A) Cash Restriction: Donations exceeding ₹${CASH_DONATION_MAX_LIMIT.toLocaleString()} paid in cash are completely DISALLOWED. Payment must be made through banking channels.`,
      complianceGuidance:
        'Pay via UPI, cheque, RTGS, or credit card to claim 100% tax deduction.',
    };
  }

  const taxSaved = Math.round((donationAmount * taxpayerMarginalRatePercent * 1.04) / 100);

  return {
    isEligibleUnderSection80gga: true,
    approvedDeductionAmount: donationAmount,
    taxSavedEstimate: taxSaved,
    ineligibilityReason: null,
    complianceGuidance: `Section 80GGA Approved: 100% deduction of ₹${donationAmount.toLocaleString()} granted against Gross Total Income. Estimated tax savings: ₹${taxSaved.toLocaleString()}. Retain Certificate of Donation with validity clause.`,
  };
}

