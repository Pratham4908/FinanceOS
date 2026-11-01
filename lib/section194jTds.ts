export type ServiceCategory194J = 'PROFESSIONAL_SERVICES' | 'TECHNICAL_SERVICES_FTS' | 'CALL_CENTER_SERVICES' | 'DIRECTOR_REMUNERATION' | 'ROYALTY_OR_NON_COMPETE';

export interface Section194jInput {
  invoiceAmountInr: number;
  serviceCategory: ServiceCategory194J;
  cumulativeFyInvoicesInr?: number; // Prior payments in FY for same category
  hasPanFurnished: boolean; // Higher 20% under 206AA if missing
}

export interface Section194jReport {
  invoiceAmountInr: number;
  cumulativeFyAmountInr: number;
  isTdsApplicable: boolean;
  statutoryTdsRatePct: number; // 2% for FTS/Call center, 10% for Professional, 20% if no PAN
  tdsDeductibleInr: number;
  netPayoutToPayeeInr: number;
  thresholdApplied: 'EXCEEDS_30K_CATEGORY_LIMIT' | 'BELOW_30K_LIMIT';
  statutoryNotes: string;
}

export const SECTION_194J_THRESHOLD_INR = 30000;
export const SECTION_194J_FTS_RATE_PCT = 2.0;
export const SECTION_194J_PROFESSIONAL_RATE_PCT = 10.0;
export const SECTION_206AA_NO_PAN_RATE_PCT = 20.0;

/**
 * Calculates Section 194J TDS for Professional & Technical Services, Call Centers,
 * and Director Remuneration under Income Tax Act rules.
 */
export function calculateSection194jTds(input: Section194jInput): Section194jReport {
  const invoice = Math.max(0, input.invoiceAmountInr);
  const prior = Math.max(0, input.cumulativeFyInvoicesInr ?? 0);
  const total = invoice + prior;

  // Director remuneration has NO threshold (TDS on every rupee); other categories have ₹30,000 threshold
  const isDirector = input.serviceCategory === 'DIRECTOR_REMUNERATION';
  const isTdsApplicable = isDirector || total > SECTION_194J_THRESHOLD_INR;

  let ratePct = 0;
  if (!isTdsApplicable) {
    ratePct = 0;
  } else if (!input.hasPanFurnished) {
    ratePct = SECTION_206AA_NO_PAN_RATE_PCT;
  } else if (
    input.serviceCategory === 'TECHNICAL_SERVICES_FTS' ||
    input.serviceCategory === 'CALL_CENTER_SERVICES'
  ) {
    ratePct = SECTION_194J_FTS_RATE_PCT; // 2% under amended Sec 194J
  } else {
    ratePct = SECTION_194J_PROFESSIONAL_RATE_PCT; // 10% for Professional / Royalty
  }

  const tds = isTdsApplicable ? Math.round(invoice * (ratePct / 100)) : 0;
  const netPayout = invoice - tds;

  let notes = "";
  if (!isTdsApplicable) {
    notes = `Cumulative fees of ₹${total.toLocaleString('en-IN')} are within ₹30,000 annual limit. Zero TDS deduction.`;
  } else if (!input.hasPanFurnished) {
    notes = `CRITICAL: Payee failed to furnish PAN. Punitive 20% TDS of ₹${tds.toLocaleString('en-IN')} mandated under Section 206AA.`;
  } else if (ratePct === 2.0) {
    notes = `Concessional 2% TDS rate applicable for Fees for Technical Services (FTS) / Call Center under Section 194J(1).`;
  } else {
    notes = `Standard 10% TDS applicable for Professional Services (legal/medical/consulting/engineering) under Section 194J.`;
  }

  return {
    invoiceAmountInr: invoice,
    cumulativeFyAmountInr: total,
    isTdsApplicable,
    statutoryTdsRatePct: ratePct,
    tdsDeductibleInr: tds,
    netPayoutToPayeeInr: netPayout,
    thresholdApplied: isTdsApplicable ? 'EXCEEDS_30K_CATEGORY_LIMIT' : 'BELOW_30K_LIMIT',
    statutoryNotes: notes,
  };
}
