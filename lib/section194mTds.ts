export type PaymentCategory194M = 'CONTRACT_WORK' | 'COMMISSION_OR_BROKERAGE' | 'PROFESSIONAL_FEES';

export interface Section194mInput {
  annualAggregatePaymentInr: number; // e.g. ₹60,00,000
  paymentCategory: PaymentCategory194M;
  hasPayeePanFurnished?: boolean;
}

export interface Section194mReport {
  annualAggregatePaymentInr: number;
  statutoryThresholdInr: number; // ₹50,00,000
  isTdsMandatory: boolean;
  statutoryTdsRatePct: number; // 2% post-Budget 2024 (or 20% without PAN)
  totalTdsDeductibleInr: number;
  netPayableToPayeeInr: number;
  challanFormRequired: string; // Form 26QD
  tdsCertificateForm: string; // Form 16D
  isTanRequired: boolean; // No TAN required!
  statutoryAdvisory: string;
}

export const SEC_194M_THRESHOLD_INR = 5000000; // ₹50 Lakhs
export const SEC_194M_BUDGET_2024_RATE_PCT = 2.0; // Reduced to 2% effective Oct 1, 2024
export const SEC_206AA_PENAL_RATE_PCT = 20.0;

/**
 * Validates Section 194M TDS obligations for Individuals/HUFs making high-value
 * contractual or professional payments exceeding ₹50,00,000 per financial year.
 */
export function calculateSection194mTds(input: Section194mInput): Section194mReport {
  const amt = Math.max(0, input.annualAggregatePaymentInr);
  const isApplicable = amt > SEC_194M_THRESHOLD_INR;
  const hasPan = input.hasPayeePanFurnished ?? true;

  if (!isApplicable) {
    return {
      annualAggregatePaymentInr: amt,
      statutoryThresholdInr: SEC_194M_THRESHOLD_INR,
      isTdsMandatory: false,
      statutoryTdsRatePct: 0,
      totalTdsDeductibleInr: 0,
      netPayableToPayeeInr: amt,
      challanFormRequired: 'None (Below ₹50 Lakh threshold)',
      tdsCertificateForm: 'None',
      isTanRequired: false,
      statutoryAdvisory: `Total payment of ₹${amt.toLocaleString('en-IN')} is within statutory ₹50 Lakh ceiling. No Section 194M TDS applicable.`,
    };
  }

  const rate = hasPan ? SEC_194M_BUDGET_2024_RATE_PCT : SEC_206AA_PENAL_RATE_PCT;
  const tds = Math.round(amt * (rate / 100));
  const netPayable = amt - tds;

  return {
    annualAggregatePaymentInr: amt,
    statutoryThresholdInr: SEC_194M_THRESHOLD_INR,
    isTdsMandatory: true,
    statutoryTdsRatePct: rate,
    totalTdsDeductibleInr: tds,
    netPayableToPayeeInr: netPayable,
    challanFormRequired: 'Form 26QD (PAN-based challan-cum-statement within 30 days)',
    tdsCertificateForm: 'Form 16D (Issue within 15 days of filing Form 26QD)',
    isTanRequired: false,
    statutoryAdvisory: `MANDATORY TDS: Deduct ${rate}% TDS (₹${tds.toLocaleString('en-IN')}) under Section 194M. Remit via Form 26QD using your PAN (no TAN required). Remit net ₹${netPayable.toLocaleString('en-IN')} to payee.`,
  };
}
