export interface Section194nInput {
  annualAggregateCashWithdrawnInr: number; // Across all accounts in the bank
  hasFiledItrPast3Years: boolean; // True for regular filers, False for non-filers
  isExemptEntity?: boolean; // Govt, bank, white label ATM operator, APMC trader
}

export interface Section194nReport {
  annualAggregateCashWithdrawnInr: number;
  hasFiledItrPast3Years: boolean;
  isTdsApplicable: boolean;
  statutoryThresholdInr: number; // ₹1 Crore for filers, ₹20 Lakhs for non-filers
  tdsAt2PctAmountInr: number;
  tdsAt5PctAmountInr: number;
  totalTdsDeductedInr: number;
  netCashReceivedInHandInr: number;
  complianceWarning: string;
}

export const SEC_194N_REGULAR_FILER_THRESHOLD_INR = 10000000; // ₹1 Crore
export const SEC_194N_NON_FILER_LOWER_THRESHOLD_INR = 2000000; // ₹20 Lakhs

/**
 * Calculates Section 194N cash withdrawal TDS (2% above ₹1 Cr for filers;
 * 2% above ₹20L and 5% above ₹1 Cr for non-filers).
 */
export function calculateSection194nCashTds(input: Section194nInput): Section194nReport {
  const cash = Math.max(0, input.annualAggregateCashWithdrawnInr);
  const isFiler = input.hasFiledItrPast3Years;
  const isExempt = Boolean(input.isExemptEntity);

  if (isExempt) {
    return {
      annualAggregateCashWithdrawnInr: cash,
      hasFiledItrPast3Years: isFiler,
      isTdsApplicable: false,
      statutoryThresholdInr: SEC_194N_REGULAR_FILER_THRESHOLD_INR,
      tdsAt2PctAmountInr: 0,
      tdsAt5PctAmountInr: 0,
      totalTdsDeductedInr: 0,
      netCashReceivedInHandInr: cash,
      complianceWarning: 'EXEMPT ENTITY: Entity is exempt from Section 194N cash withdrawal TDS provisions.',
    };
  }

  if (isFiler) {
    // Regular filer: 2% on excess above ₹1 Crore
    const excessAbove1Cr = Math.max(0, cash - SEC_194N_REGULAR_FILER_THRESHOLD_INR);
    const tds = Math.round(excessAbove1Cr * 0.02);

    return {
      annualAggregateCashWithdrawnInr: cash,
      hasFiledItrPast3Years: true,
      isTdsApplicable: tds > 0,
      statutoryThresholdInr: SEC_194N_REGULAR_FILER_THRESHOLD_INR,
      tdsAt2PctAmountInr: tds,
      tdsAt5PctAmountInr: 0,
      totalTdsDeductedInr: tds,
      netCashReceivedInHandInr: cash - tds,
      complianceWarning: tds > 0
        ? `FILER 2% TDS ACTIVE: Bank will deduct ₹${tds.toLocaleString('en-IN')} (2% on ₹${excessAbove1Cr.toLocaleString('en-IN')} excess above ₹1 Crore). Claimable as tax credit in Form 26AS.`
        : `Cash withdrawals of ₹${cash.toLocaleString('en-IN')} are within the ₹1 Crore threshold. ₹0 TDS.`,
    };
  }

  // Non-filer: 2% on ₹20L to ₹1Cr, 5% on excess above ₹1Cr
  let tds2Pct = 0;
  let tds5Pct = 0;

  if (cash > SEC_194N_REGULAR_FILER_THRESHOLD_INR) {
    // 2% on 80 Lakhs (from 20L to 1Cr) = 1,60,000
    tds2Pct = Math.round((SEC_194N_REGULAR_FILER_THRESHOLD_INR - SEC_194N_NON_FILER_LOWER_THRESHOLD_INR) * 0.02);
    // 5% on excess above 1Cr
    const excessAbove1Cr = cash - SEC_194N_REGULAR_FILER_THRESHOLD_INR;
    tds5Pct = Math.round(excessAbove1Cr * 0.05);
  } else if (cash > SEC_194N_NON_FILER_LOWER_THRESHOLD_INR) {
    const excessAbove20L = cash - SEC_194N_NON_FILER_LOWER_THRESHOLD_INR;
    tds2Pct = Math.round(excessAbove20L * 0.02);
  }

  const totalTds = tds2Pct + tds5Pct;

  return {
    annualAggregateCashWithdrawnInr: cash,
    hasFiledItrPast3Years: false,
    isTdsApplicable: totalTds > 0,
    statutoryThresholdInr: SEC_194N_NON_FILER_LOWER_THRESHOLD_INR,
    tdsAt2PctAmountInr: tds2Pct,
    tdsAt5PctAmountInr: tds5Pct,
    totalTdsDeductedInr: totalTds,
    netCashReceivedInHandInr: cash - totalTds,
    complianceWarning: totalTds > 0
      ? `PENAL NON-FILER TDS: Bank will deduct ₹${totalTds.toLocaleString('en-IN')} (2% between ₹20L-₹1Cr, 5% above ₹1Cr). File past pending ITRs immediately to restore ₹1 Crore threshold!`
      : `Within non-filer ₹20 Lakh threshold. ₹0 TDS.`,
  };
}
