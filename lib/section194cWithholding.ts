export type ContractorCategory = 'INDIVIDUAL_OR_HUF' | 'COMPANY_OR_FIRM_OR_LLP';

export interface Section194cInput {
  invoiceAmountInr: number;
  contractorType?: ContractorCategory; // 1% for Ind/HUF, 2% for Company/Firm
  cumulativeFyInvoicesInr?: number; // Prior invoices paid to same contractor in FY
  hasPanFurnished: boolean; // Without PAN, rate jumps to 20% under Sec 206AA
}

export interface Section194cReport {
  invoiceAmountInr: number;
  cumulativeFyAmountInr: number;
  isTdsApplicable: boolean;
  statutoryTdsRatePct: number; // 1% (Ind/HUF) or 2% (Entity), or 20% if no PAN
  tdsDeductibleInr: number;
  netPayoutToContractorInr: number;
  thresholdApplied: 'SINGLE_INVOICE_EXCEEDS_30K' | 'CUMULATIVE_FY_EXCEEDS_100K' | 'BELOW_THRESHOLDS';
  guidance: string;
}

export const SECTION_194C_SINGLE_THRESHOLD_INR = 30000;
export const SECTION_194C_CUMULATIVE_THRESHOLD_INR = 100000;
export const SECTION_194C_INDIVIDUAL_RATE_PCT = 1.0;
export const SECTION_194C_ENTITY_RATE_PCT = 2.0;
export const SECTION_206AA_NO_PAN_RATE_PCT = 20.0;

/**
 * Calculates Section 194C TDS on payments to contractors, sub-contractors, and freelancers.
 */
export function calculateSection194cTds(input: Section194cInput): Section194cReport {
  const invoice = Math.max(0, input.invoiceAmountInr);
  const prior = Math.max(0, input.cumulativeFyInvoicesInr ?? 0);
  const totalFy = invoice + prior;

  const exceedsSingle = invoice > SECTION_194C_SINGLE_THRESHOLD_INR;
  const exceedsCumulative = totalFy > SECTION_194C_CUMULATIVE_THRESHOLD_INR;
  const isTdsApplicable = exceedsSingle || exceedsCumulative;

  let threshold: Section194cReport['thresholdApplied'] = 'BELOW_THRESHOLDS';
  if (exceedsSingle) {
    threshold = 'SINGLE_INVOICE_EXCEEDS_30K';
  } else if (exceedsCumulative) {
    threshold = 'CUMULATIVE_FY_EXCEEDS_100K';
  }

  let ratePct = 0;
  if (!isTdsApplicable) {
    ratePct = 0;
  } else if (!input.hasPanFurnished) {
    ratePct = SECTION_206AA_NO_PAN_RATE_PCT; // Higher 20% rate if PAN absent
  } else if (input.contractorType === 'COMPANY_OR_FIRM_OR_LLP') {
    ratePct = SECTION_194C_ENTITY_RATE_PCT; // 2%
  } else {
    ratePct = SECTION_194C_INDIVIDUAL_RATE_PCT; // 1%
  }

  const tds = isTdsApplicable ? Math.round(invoice * (ratePct / 100)) : 0;
  const netPayout = invoice - tds;

  let advice = "";
  if (!isTdsApplicable) {
    advice = `Below threshold (Single <= ₹30,000 and Cumulative FY <= ₹1,00,000). Zero TDS deduction required.`;
  } else if (!input.hasPanFurnished) {
    advice = `CRITICAL: Contractor failed to furnish valid PAN! Section 206AA mandates punitive 20% TDS of ₹${tds.toLocaleString('en-IN')}.`;
  } else {
    advice = `Deduct ${ratePct}% TDS of ₹${tds.toLocaleString('en-IN')}. Deposit before 7th of following month and issue Form 16A quarterly.`;
  }

  return {
    invoiceAmountInr: invoice,
    cumulativeFyAmountInr: totalFy,
    isTdsApplicable,
    statutoryTdsRatePct: ratePct,
    tdsDeductibleInr: tds,
    netPayoutToContractorInr: netPayout,
    thresholdApplied: threshold,
    guidance: advice,
  };
}

