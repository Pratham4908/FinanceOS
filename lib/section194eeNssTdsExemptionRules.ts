/**
 * Feature 365: Section 194-EE National Savings Scheme (NSS-87) Repayment 20% TDS & Demise Immunity Engine
 *
 * Statutory References:
 * - Section 194EE of the Income-tax Act, 1961.
 * - Section 80CCA(2)(a) (Withdrawal of deposits and interest from National Savings Scheme, 1987).
 * - Central Board of Direct Taxes (CBDT) Circular No. 527.
 *
 * Key Statutory Rules:
 * 1. Scope: Any payment of deposit plus interest made under Section 80CCA(2)(a) out of an NSS-87 account.
 * 2. 20% Mandatory Withholding Rate:
 *    - Withholding is levied at a flat statutory rate of 20% at the time of payment.
 * 3. ₹2,500 De Minimis Threshold:
 *    - No deduction is made if the aggregate payment in a financial year is less than ₹2,500.
 * 4. Demise of Depositor Absolute Tax Immunity:
 *    - Where the payout is made to the legal heirs or nominees of the deceased depositor:
 *      (a) Zero TDS under Section 194EE proviso, AND
 *      (b) Complete 100% income tax exemption under Section 80CCA(2) proviso!
 * 5. Form 15G / 15H Declaration:
 *    - Senior citizens or individuals with nil taxable income can submit Form 15G / Form 15H to prevent TDS.
 */

export type NssPayeeType = 'ORIGINAL_DEPOSITOR' | 'LEGAL_HEIR_OR_NOMINEE_ON_DEMISE';

export interface Section194eeInput {
  payeeType: NssPayeeType;
  grossNssPayoutAmount: number; // Principal + Accumulated Interest
  hasSubmittedForm15gOr15h: boolean;
  payeeHasValidPan: boolean;
  marginalTaxBracketPercent?: number; // e.g. 30%
}

export interface Section194eeResult {
  isTdsApplicable: boolean;
  exemptionReason?: string;
  grossPayoutAmount: number;
  statutoryThreshold: number; // ₹2,500
  applicableTdsRatePercent: number; // 20% (or 0% if exempt)
  tdsDeductible: number;
  netPayoutToPayee: number;
  is100PercentTaxExemptInHandsOfPayee: boolean;
  notes: string[];
}

export const SECTION_194EE_THRESHOLD = 2500; // ₹2,500
export const SECTION_194EE_STANDARD_RATE = 20.0; // 20%

export function calculateSection194eeNssTds(input: Section194eeInput): Section194eeResult {
  const notes: string[] = [];
  const payout = Math.max(0, input.grossNssPayoutAmount);

  // Rule 1: Demise of depositor absolute immunity
  if (input.payeeType === 'LEGAL_HEIR_OR_NOMINEE_ON_DEMISE') {
    notes.push(
      'Section 80CCA & 194EE Proviso Immunity: Payment to legal heirs on demise of depositor is 100% TAX-FREE and exempt from TDS.',
    );
    notes.push('Heirs receive full principal and interest without any deduction or income tax liability.');

    return {
      isTdsApplicable: false,
      exemptionReason:
        'Payment to legal heirs on death of the depositor is explicitly exempt from Section 194EE TDS and Section 80CCA tax.',
      grossPayoutAmount: payout,
      statutoryThreshold: SECTION_194EE_THRESHOLD,
      applicableTdsRatePercent: 0,
      tdsDeductible: 0,
      netPayoutToPayee: payout,
      is100PercentTaxExemptInHandsOfPayee: true,
      notes,
    };
  }

  // Rule 2: Form 15G / 15H submission
  if (input.hasSubmittedForm15gOr15h) {
    notes.push('Valid Form 15G / 15H Furnished: Zero TDS deducted at post office/bank counter.');
    return {
      isTdsApplicable: false,
      exemptionReason: 'Form 15G/15H self-declaration accepted for NIL withholding.',
      grossPayoutAmount: payout,
      statutoryThreshold: SECTION_194EE_THRESHOLD,
      applicableTdsRatePercent: 0,
      tdsDeductible: 0,
      netPayoutToPayee: payout,
      is100PercentTaxExemptInHandsOfPayee: false,
      notes,
    };
  }

  // Rule 3: Sub-₹2,500 threshold
  if (payout < SECTION_194EE_THRESHOLD) {
    notes.push(`Payout of ₹${payout.toLocaleString('en-IN')} is below statutory threshold of ₹2,500.`);
    return {
      isTdsApplicable: false,
      exemptionReason: `Gross payout is below ₹2,500 threshold. Zero TDS under Section 194EE.`,
      grossPayoutAmount: payout,
      statutoryThreshold: SECTION_194EE_THRESHOLD,
      applicableTdsRatePercent: 0,
      tdsDeductible: 0,
      netPayoutToPayee: payout,
      is100PercentTaxExemptInHandsOfPayee: false,
      notes,
    };
  }

  // Standard 20% TDS
  let rate = SECTION_194EE_STANDARD_RATE;
  if (!input.payeeHasValidPan) {
    rate = 20.0;
  }
  const tds = (payout * rate) / 100;
  const netDisbursed = payout - tds;

  notes.push(`Mandatory 20.0% TDS deducted under Section 194EE on ₹${payout.toLocaleString('en-IN')} NSS payout.`);
  notes.push('Withdrawn amount is taxable as income in the year of receipt under Section 80CCA(2).');

  return {
    isTdsApplicable: true,
    grossPayoutAmount: payout,
    statutoryThreshold: SECTION_194EE_THRESHOLD,
    applicableTdsRatePercent: rate,
    tdsDeductible: Math.round(tds),
    netPayoutToPayee: Math.round(netDisbursed),
    is100PercentTaxExemptInHandsOfPayee: false,
    notes,
  };
}
