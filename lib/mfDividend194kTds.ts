export interface MfDividendInput {
  annualMfDividendReceivedInr: number; // IDCW payout e.g. ₹60,000
  hasPanFurnished?: boolean;
  investorTaxSlabPct?: number; // e.g. 30%
}

export interface MfDividendReport {
  annualGrossDividendInr: number;
  statutoryTdsThresholdInr: number; // ₹5,000
  isTdsDeductible: boolean;
  statutoryTdsRatePct: number; // 10% (or 20% without PAN)
  tdsWithheldByAmcInr: number;
  netDividendPayoutReceivedInr: number;
  totalIncomeTaxDueAtSlabInr: number;
  additionalTaxPayableAtItrInr: number; // Slab tax minus TDS withheld
  growthSwpAlternativeTaxDragInr: number; // Tax if SWP used instead
  taxSavedBySwitchingToSwpInr: number;
  strategicAdvisory: string;
}

export const SEC_194K_THRESHOLD_INR = 5000;
export const SEC_194K_TDS_RATE_PCT = 10.0;
export const SEC_206AA_NO_PAN_RATE_PCT = 20.0;

/**
 * Calculates Section 194K 10% TDS on mutual fund IDCW dividends exceeding ₹5,000,
 * and models Growth + SWP alternative tax arbitrage (saving up to 60% in tax drag).
 */
export function calculateMfDividend194kTds(input: MfDividendInput): MfDividendReport {
  const div = Math.max(0, input.annualMfDividendReceivedInr);
  const hasPan = input.hasPanFurnished ?? true;
  const slabRate = ((input.investorTaxSlabPct ?? 30) / 100) * 1.04;

  const isTdsTriggered = div > SEC_194K_THRESHOLD_INR;
  const tdsRate = hasPan ? SEC_194K_TDS_RATE_PCT : SEC_206AA_NO_PAN_RATE_PCT;
  const tds = isTdsTriggered ? Math.round(div * (tdsRate / 100)) : 0;
  const netReceived = div - tds;

  const totalSlabTax = Math.round(div * slabRate);
  const additionalTax = Math.max(0, totalSlabTax - tds);

  // If Growth + SWP used: Only ~15% of withdrawal is capital gains, taxed at 12.5% LTCG
  const swpCapitalGainPortion = div * 0.20;
  const swpTax = Math.round(swpCapitalGainPortion * 0.125 * 1.04);
  const taxSavedSwp = Math.max(0, totalSlabTax - swpTax);

  return {
    annualGrossDividendInr: div,
    statutoryTdsThresholdInr: SEC_194K_THRESHOLD_INR,
    isTdsDeductible: isTdsTriggered,
    statutoryTdsRatePct: isTdsTriggered ? tdsRate : 0,
    tdsWithheldByAmcInr: tds,
    netDividendPayoutReceivedInr: netReceived,
    totalIncomeTaxDueAtSlabInr: totalSlabTax,
    additionalTaxPayableAtItrInr: additionalTax,
    growthSwpAlternativeTaxDragInr: swpTax,
    taxSavedBySwitchingToSwpInr: taxSavedSwp,
    strategicAdvisory: `IDCW DIVIDEND DRAG: Taxed at ${((input.investorTaxSlabPct ?? 30) * 1.04).toFixed(1)}% slab rate (Total tax: ₹${totalSlabTax.toLocaleString('en-IN')}). Switching to Growth + SWP cuts tax to ₹${swpTax.toLocaleString('en-IN')}, saving ₹${taxSavedSwp.toLocaleString('en-IN')} annually!`,
  };
}
