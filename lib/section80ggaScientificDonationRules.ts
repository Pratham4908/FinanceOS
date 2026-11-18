/**
 * Feature 316: Section 80GGA 100% Scientific Research & Rural Development Donation Engine
 *
 * Statutory Reference: Section 80GGA of the Income-tax Act, 1961.
 * Governs deductions for donations made towards scientific research or rural development.
 *
 * Key Statutory Rules:
 * 1. Eligibility: Only taxpayers who DO NOT have income chargeable under the head
 *    "Profits and Gains of Business or Profession" (PGBP) are eligible. (Taxpayers with
 *    business income must claim under Section 35 instead).
 * 2. Deduction Percentage: 100% of the eligible donation amount.
 * 3. Cash Limit: Max ₹2,000 allowed in cash. Any donation exceeding ₹2,000 paid in cash
 *    receives ZERO deduction under Section 80GGA(2A).
 * 4. Eligible Institutions:
 *    - Approved scientific research association / university / college (Section 35(1)(ii)/(iii)).
 *    - Approved association/institution for rural development (Section 35CCA).
 *    - National Urban Poverty Eradication Fund (NUPEF).
 *    - National Rural Development Fund (NRDF).
 * 5. Ceiling: Total deduction capped at Gross Total Income (cannot create tax loss).
 */

export type EligibleInstitutionCategory =
  | 'SCIENTIFIC_RESEARCH'
  | 'SOCIAL_OR_STATISTICAL_RESEARCH'
  | 'RURAL_DEVELOPMENT_PROGRAM'
  | 'CONSERVATION_NATURAL_RESOURCES'
  | 'NATIONAL_URBAN_POVERTY_FUND';

export interface Section80ggaInput {
  hasBusinessIncome: boolean; // PGBP
  institutionCategory: EligibleInstitutionCategory;
  institutionName: string;
  isApprovalValidAtDonationTime: boolean;
  donationAmount: number;
  paymentMode: 'CASH' | 'CHEQUE' | 'DEMAND_DRAFT' | 'ELECTRONIC_CLEARING' | 'UPI_NETBANKING';
  grossTotalIncome: number;
}

export interface Section80ggaResult {
  isEligible: boolean;
  disqualificationReason?: string;
  deductibleAmount: number;
  taxSavedAt30Percent: number;
  cashCapViolation: boolean;
  institutionCategory: EligibleInstitutionCategory;
  notes: string[];
}

export function calculateSection80ggaDeduction(input: Section80ggaInput): Section80ggaResult {
  const notes: string[] = [];

  // Rule 1: Business income disqualification
  if (input.hasBusinessIncome) {
    return {
      isEligible: false,
      disqualificationReason:
        'Taxpayers with income under "Profits and Gains of Business or Profession" (PGBP) cannot claim Section 80GGA. Business taxpayers must claim under Section 35.',
      deductibleAmount: 0,
      taxSavedAt30Percent: 0,
      cashCapViolation: false,
      institutionCategory: input.institutionCategory,
      notes: ['Disqualified due to presence of PGBP income.'],
    };
  }

  // Rule 2: Institution approval
  if (!input.isApprovalValidAtDonationTime) {
    return {
      isEligible: false,
      disqualificationReason:
        'Donation was made to an institution whose Section 35/35CCA approval was not active or valid.',
      deductibleAmount: 0,
      taxSavedAt30Percent: 0,
      cashCapViolation: false,
      institutionCategory: input.institutionCategory,
      notes: ['Invalid or revoked institutional approval.'],
    };
  }

  // Rule 3: Cash ceiling under Section 80GGA(2A)
  const isCash = input.paymentMode === 'CASH';
  const cashCapViolation = isCash && input.donationAmount > 2000;

  if (cashCapViolation) {
    return {
      isEligible: false,
      disqualificationReason:
        'Section 80GGA(2A) explicitly disallows any deduction for cash donations exceeding ₹2,000. Amount must be paid via banking/digital channels.',
      deductibleAmount: 0,
      taxSavedAt30Percent: 0,
      cashCapViolation: true,
      institutionCategory: input.institutionCategory,
      notes: [
        `Cash payment of ₹${input.donationAmount.toLocaleString('en-IN')} exceeds statutory ₹2,000 cash threshold. Zero deduction allowed.`,
      ],
    };
  }

  // 100% deduction capped at Gross Total Income
  const eligibleAmount = Math.max(0, input.donationAmount);
  const deductibleAmount = Math.min(eligibleAmount, Math.max(0, input.grossTotalIncome));
  const taxSavedAt30Percent = Math.round(deductibleAmount * 0.312); // with 4% cess

  notes.push('100% deduction approved under Section 80GGA.');
  if (isCash && input.donationAmount <= 2000) {
    notes.push('Cash donation of ₹2,000 or below is permitted under Section 80GGA(2A).');
  } else {
    notes.push(`Digital/Banking payment verified via ${input.paymentMode}.`);
  }

  if (deductibleAmount < eligibleAmount) {
    notes.push(
      `Deduction capped at Gross Total Income (₹${input.grossTotalIncome.toLocaleString('en-IN')}).`,
    );
  }

  return {
    isEligible: true,
    deductibleAmount,
    taxSavedAt30Percent,
    cashCapViolation: false,
    institutionCategory: input.institutionCategory,
    notes,
  };
}
