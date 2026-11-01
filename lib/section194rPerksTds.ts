export interface Section194rInput {
  perquisiteFairMarketValueInr: number;
  perquisiteType?: 'DEALER_INCENTIVE_TRIP' | 'ELECTRONICS_GIFT' | 'BUSINESS_VOUCHER' | 'VEHICLE_REWARD' | 'FREE_SAMPLES';
  isInKindOnly: boolean; // Wholly or partly in-kind (no cash component)
  cumulativeFinancialYearPerksInr?: number; // Prior perks received in same FY
  providerGrossesUpTds?: boolean; // If provider pays TDS on behalf of recipient
}

export interface Section194rReport {
  fairMarketValueInr: number;
  cumulativePerksTotalInr: number;
  isTdsMandatory: boolean; // Over ₹20,000 threshold
  tdsRatePct: number; // 10%
  baseTdsDeductionInr: number;
  grossedUpTdsAmountInr: number; // TDS / (1 - 0.10) if provider bears the tax
  recipientNetPerkValueInr: number;
  complianceRule: string;
}

export const SECTION_194R_THRESHOLD_INR = 20000;
export const SECTION_194R_TDS_RATE_PCT = 10;

/**
 * Calculates Section 194R 10% TDS obligations for business gifts, perks, and incentives.
 */
export function calculateSection194rTds(input: Section194rInput): Section194rReport {
  const fmv = Math.max(0, input.perquisiteFairMarketValueInr);
  const prior = Math.max(0, input.cumulativeFinancialYearPerksInr ?? 0);
  const total = fmv + prior;

  const isTdsMandatory = total > SECTION_194R_THRESHOLD_INR;
  const baseTds = isTdsMandatory ? Math.round(fmv * (SECTION_194R_TDS_RATE_PCT / 100)) : 0;

  // Grossing up under Section 194R if provider pays TDS on behalf of recipient
  // Formula: Perk / (1 - 0.10) * 0.10
  const grossedUpTds = input.providerGrossesUpTds && isTdsMandatory
    ? Math.round((fmv / 0.90) * 0.10)
    : baseTds;

  let rule = "";
  if (!isTdsMandatory) {
    rule = `Cumulative FY perks of ₹${total.toLocaleString('en-IN')} do not exceed ₹20,000 threshold. Zero TDS applicable.`;
  } else if (input.isInKindOnly) {
    rule = `In-kind perquisite requires 10% TDS (₹${baseTds.toLocaleString('en-IN')}) to be deposited before release. Provider must obtain Form 26AS/Challan proof or gross-up under CBDT Circular 12/2022.`;
  } else {
    rule = `Deduct 10% TDS of ₹${baseTds.toLocaleString('en-IN')} from the cash component of the incentive under Section 194R.`;
  }

  return {
    fairMarketValueInr: fmv,
    cumulativePerksTotalInr: total,
    isTdsMandatory,
    tdsRatePct: SECTION_194R_TDS_RATE_PCT,
    baseTdsDeductionInr: baseTds,
    grossedUpTdsAmountInr: grossedUpTds,
    recipientNetPerkValueInr: fmv,
    complianceRule: rule,
  };
}

