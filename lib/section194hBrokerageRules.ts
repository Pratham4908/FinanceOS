/**
 * Feature 349: Section 194-H Brokerage or Commission TDS & ₹15,000 Threshold Sentinel
 *
 * Statutory References:
 * - Section 194-H of the Income-tax Act, 1961.
 * - Finance (No. 2) Act, 2024 Amendment (TDS rate slashed from 5% to 2% effective October 1, 2024).
 * - Section 206AA (Higher rate of 20% in absence of valid PAN).
 * - Section 194D (Insurance commission excluded from 194H).
 *
 * Key Statutory Rules:
 * 1. Scope: Any person paying brokerage or commission (other than insurance commission) to a resident.
 * 2. Individual / HUF Audit Precondition:
 *    - An Individual or HUF is obligated to deduct TDS under 194-H ONLY IF total business turnover
 *      exceeded ₹1 Crore or gross professional receipts exceeded ₹50 Lakhs in the immediately preceding FY.
 * 3. ₹15,000 Statutory Exemption Threshold:
 *    - No deduction if aggregate commission/brokerage credited or paid during the FY <= ₹15,000.
 * 4. Dual-Era Statutory Rates:
 *    - Payments before 01.10.2024: 5%.
 *    - Payments on or after 01.10.2024 (Budget 2024): 2%.
 *    - Non-furnishing of PAN (Section 206AA): 20%.
 */

export type PayerEntity = 'CORPORATE_OR_FIRM' | 'INDIVIDUAL_OR_HUF';

export interface Section194hInput {
  payerType: PayerEntity;
  payerPrecedingYearTurnover: number; // Evaluated if Individual/HUF (₹1Cr / ₹50L)
  isPayerBusinessOrProfession: boolean;
  cumulativeBrokeragePaidInFy: number;
  paymentDateIsOnOrAfterOct1_2024: boolean;
  payeeHasValidPan: boolean;
  isInsuranceCommission: boolean; // Under 194D, not 194H
  isUnderwritingCommission: boolean; // Statutorily exempt
}

export interface Section194hResult {
  isTdsApplicable: boolean;
  exemptionOrDisqualificationReason?: string;
  cumulativePaymentAmount: number;
  statutoryThreshold: number; // ₹15,000
  applicableTdsRatePercent: number; // 2% or 5% (or 20% if no PAN)
  tdsDeductible: number;
  netPayableToBroker: number;
  isBudget2024RateCutApplied: boolean;
  notes: string[];
}

export const SECTION_194H_THRESHOLD = 15000; // ₹15,000

export function calculateSection194hTds(input: Section194hInput): Section194hResult {
  const notes: string[] = [];
  const amount = Math.max(0, input.cumulativeBrokeragePaidInFy);

  // Rule 1: Exclusions (Insurance under 194D, Underwriting exempt)
  if (input.isInsuranceCommission) {
    return {
      isTdsApplicable: false,
      exemptionOrDisqualificationReason:
        'Insurance commission is strictly governed by Section 194D (5%), not Section 194-H.',
      cumulativePaymentAmount: amount,
      statutoryThreshold: SECTION_194H_THRESHOLD,
      applicableTdsRatePercent: 0,
      tdsDeductible: 0,
      netPayableToBroker: amount,
      isBudget2024RateCutApplied: false,
      notes: ['Exempt from Section 194-H (Refer Section 194D).'],
    };
  }

  if (input.isUnderwritingCommission) {
    return {
      isTdsApplicable: false,
      exemptionOrDisqualificationReason:
        'Underwriting commission is explicitly excluded from the definition of commission under Section 194-H.',
      cumulativePaymentAmount: amount,
      statutoryThreshold: SECTION_194H_THRESHOLD,
      applicableTdsRatePercent: 0,
      tdsDeductible: 0,
      netPayableToBroker: amount,
      isBudget2024RateCutApplied: false,
      notes: ['Underwriting commission exemption under Section 194-H explanation.'],
    };
  }

  // Rule 2: Individual/HUF audit threshold
  if (input.payerType === 'INDIVIDUAL_OR_HUF') {
    const turnoverLimit = input.isPayerBusinessOrProfession ? 10000000 : 5000000;
    if (input.payerPrecedingYearTurnover <= turnoverLimit) {
      return {
        isTdsApplicable: false,
        exemptionOrDisqualificationReason: `Payer is Individual/HUF whose preceding FY turnover (₹${input.payerPrecedingYearTurnover.toLocaleString('en-IN')}) did not exceed ₹1 Crore / ₹50 Lakhs audit threshold. Exempt from Section 194-H withholding.`,
        cumulativePaymentAmount: amount,
        statutoryThreshold: SECTION_194H_THRESHOLD,
        applicableTdsRatePercent: 0,
        tdsDeductible: 0,
        netPayableToBroker: amount,
        isBudget2024RateCutApplied: false,
        notes: ['Individual/HUF audit threshold immunity.'],
      };
    }
  }

  // Rule 3: ₹15,000 statutory ceiling
  if (amount <= SECTION_194H_THRESHOLD) {
    return {
      isTdsApplicable: false,
      exemptionOrDisqualificationReason: `Cumulative brokerage/commission of ₹${amount.toLocaleString('en-IN')} is within the statutory ₹15,000 threshold. Zero TDS.`,
      cumulativePaymentAmount: amount,
      statutoryThreshold: SECTION_194H_THRESHOLD,
      applicableTdsRatePercent: 0,
      tdsDeductible: 0,
      netPayableToBroker: amount,
      isBudget2024RateCutApplied: false,
      notes: ['Aggregate FY threshold not breached.'],
    };
  }

  // Rule 4: Rate calculation (Budget 2024 cut to 2% vs Old 5% vs 20% no-PAN)
  let rate = 0;
  let isRateCut = false;
  if (!input.payeeHasValidPan) {
    rate = 20.0; // Section 206AA
    notes.push('Section 206AA Invoked: In absence of valid PAN, TDS rate is 20%.');
  } else if (input.paymentDateIsOnOrAfterOct1_2024) {
    rate = 2.0; // Budget 2024 rate cut
    isRateCut = true;
    notes.push('Budget 2024 Rate Cut Applied: Concessional 2% TDS rate effective 01.10.2024.');
  } else {
    rate = 5.0; // Pre-October 2024 rate
    notes.push('Pre-October 1, 2024 statutory rate: 5% TDS.');
  }

  const tds = (amount * rate) / 100;
  const netPayable = amount - tds;

  return {
    isTdsApplicable: true,
    cumulativePaymentAmount: amount,
    statutoryThreshold: SECTION_194H_THRESHOLD,
    applicableTdsRatePercent: rate,
    tdsDeductible: Math.round(tds),
    netPayableToBroker: Math.round(netPayable),
    isBudget2024RateCutApplied: isRateCut,
    notes,
  };
}
