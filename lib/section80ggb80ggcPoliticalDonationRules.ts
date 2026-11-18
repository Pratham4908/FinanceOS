/**
 * Feature 322: Section 80GGB & 80GGC Political Parties & Electoral Trusts Contribution Shield
 *
 * Statutory References:
 * - Section 80GGB of the Income-tax Act, 1961 (Deduction for Indian Companies).
 * - Section 80GGC of the Income-tax Act, 1961 (Deduction for Individuals, HUFs, Firms, AOPs).
 * - Section 29A of the Representation of the People Act, 1951 (Registered Political Parties).
 * - Electoral Trust Scheme, 2013 (Notification No. S.O. 309(E)).
 * - Section 182 of the Companies Act, 2013.
 *
 * Key Statutory Rules:
 * 1. Eligible Recipients:
 *    - Political party registered under Section 29A of RPA, 1951.
 *    - Approved Electoral Trust approved by CBDT.
 * 2. Cash Donation Strict Ban: Provisos to 80GGB and 80GGC state that NO deduction shall be
 *    allowed in respect of any sum contributed by way of cash.
 * 3. Eligible Donors:
 *    - 80GGB: Any Indian company (excluding government companies and companies < 3 years old).
 *    - 80GGC: Any individual, HUF, firm, or LLP (excluding local authorities and artificial
 *      juridical persons wholly/partly funded by the government).
 * 4. Percentage Deduction: 100% of the contribution amount, capped at Gross Total Income.
 */

export type ContributorEntity =
  | 'INDIVIDUAL'
  | 'HUF'
  | 'PARTNERSHIP_FIRM_OR_LLP'
  | 'INDIAN_COMPANY'
  | 'GOVERNMENT_COMPANY'
  | 'LOCAL_AUTHORITY';

export interface PoliticalDonationInput {
  contributorEntity: ContributorEntity;
  companyYearsInExistence?: number; // Companies Act 182 requires >= 3 years
  recipientType: 'REGISTERED_POLITICAL_PARTY_SEC_29A' | 'APPROVED_ELECTORAL_TRUST' | 'UNREGISTERED_POLITICAL_GROUP';
  donationAmount: number;
  paymentMode: 'CASH' | 'ACCOUNT_PAYEE_CHEQUE' | 'NEFT_RTGS' | 'UPI_ONLINE_BANKING';
  grossTotalIncome: number;
}

export interface PoliticalDonationResult {
  isEligible: boolean;
  governingSection: '80GGB' | '80GGC' | 'NONE';
  disqualificationReason?: string;
  donationAmount: number;
  deductibleAmount: number;
  taxSavedAt30Percent: number;
  isCashViolation: boolean;
  notes: string[];
}

export function calculatePoliticalDonationDeduction(
  input: PoliticalDonationInput,
): PoliticalDonationResult {
  const notes: string[] = [];
  const donation = Math.max(0, input.donationAmount);

  // Rule 1: Cash prohibition under provisos to 80GGB and 80GGC
  if (input.paymentMode === 'CASH') {
    return {
      isEligible: false,
      governingSection: 'NONE',
      disqualificationReason:
        'Statutory Disqualification: Provisos to Section 80GGB and 80GGC strictly mandate zero deduction for any donation made in cash.',
      donationAmount: donation,
      deductibleAmount: 0,
      taxSavedAt30Percent: 0,
      isCashViolation: true,
      notes: ['Cash contributions are completely barred from tax deduction.'],
    };
  }

  // Rule 2: Recipient must be registered under Sec 29A RPA 1951 or an approved Electoral Trust
  if (input.recipientType === 'UNREGISTERED_POLITICAL_GROUP') {
    return {
      isEligible: false,
      governingSection: 'NONE',
      disqualificationReason:
        'Donation was made to an unregistered political group. Must be registered under Section 29A of RPA 1951 or an approved Electoral Trust.',
      donationAmount: donation,
      deductibleAmount: 0,
      taxSavedAt30Percent: 0,
      isCashViolation: false,
      notes: ['Recipient entity not recognized under statutory election law.'],
    };
  }

  // Rule 3: Entity qualification
  if (input.contributorEntity === 'GOVERNMENT_COMPANY' || input.contributorEntity === 'LOCAL_AUTHORITY') {
    return {
      isEligible: false,
      governingSection: 'NONE',
      disqualificationReason:
        'Government companies and local authorities are statutorily barred from making political contributions under Companies Act 182 and Section 80GGC.',
      donationAmount: donation,
      deductibleAmount: 0,
      taxSavedAt30Percent: 0,
      isCashViolation: false,
      notes: ['Ineligible contributor entity type.'],
    };
  }

  let section: '80GGB' | '80GGC' = '80GGC';

  if (input.contributorEntity === 'INDIAN_COMPANY') {
    section = '80GGB';
    const age = input.companyYearsInExistence ?? 0;
    if (age < 3) {
      return {
        isEligible: false,
        governingSection: '80GGB',
        disqualificationReason:
          'Under Section 182(1) of the Companies Act 2013, a company that has been in existence for less than 3 financial years cannot contribute to political parties.',
        donationAmount: donation,
        deductibleAmount: 0,
        taxSavedAt30Percent: 0,
        isCashViolation: false,
        notes: ['Company existence < 3 years violated Companies Act Section 182.'],
      };
    }
    notes.push('Section 80GGB applied: 100% deduction for Indian corporate political contribution.');
  } else {
    section = '80GGC';
    notes.push('Section 80GGC applied: 100% deduction for individual / HUF / firm political contribution.');
  }

  // 100% deduction capped at Gross Total Income
  const deductibleAmount = Math.min(donation, Math.max(0, input.grossTotalIncome));
  const taxSavedAt30Percent = Math.round(deductibleAmount * 0.312); // with 4% cess

  if (deductibleAmount < donation) {
    notes.push(`Deduction capped at Gross Total Income (₹${input.grossTotalIncome.toLocaleString('en-IN')}).`);
  }

  return {
    isEligible: true,
    governingSection: section,
    donationAmount: donation,
    deductibleAmount,
    taxSavedAt30Percent,
    isCashViolation: false,
    notes,
  };
}
