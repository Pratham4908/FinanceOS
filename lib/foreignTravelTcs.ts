export type ForeignRemittanceType =
  | 'OVERSEAS_TOUR_PACKAGE'
  | 'EDUCATION_LOAN_SEC_80E'
  | 'EDUCATION_SELF_OR_MEDICAL'
  | 'OTHER_LRS_PURPOSES';

export interface ForeignTravelTcsInput {
  remittanceAmountInr: number;
  remittancePurpose: ForeignRemittanceType;
  priorRemittancesInCurrentFyInr?: number; // Prior LRS spending towards ₹7L threshold
  hasPanFurnished?: boolean;
}

export interface ForeignTravelTcsReport {
  remittanceAmountInr: number;
  remittancePurpose: ForeignRemittanceType;
  thresholdExemptionLimitInr: number; // ₹7,00,000
  applicableLowerTierTcsRatePct: number; // e.g. 5%
  applicableHigherTierTcsRatePct: number; // e.g. 20%
  lowerTierAmountInr: number;
  higherTierAmountInr: number;
  totalTcsPayableInr: number;
  totalCashOutflowInr: number; // Remittance + TCS
  aisForm26AsCreditCategory: string;
  adjustmentAdvisory: string;
}

export const SEC_206C_1G_THRESHOLD_INR = 700000;

/**
 * Calculates Section 206C(1G) Tax Collected at Source (TCS) on overseas tour packages
 * (5% up to ₹7L, 20% beyond ₹7L) and LRS foreign remittances.
 */
export function calculateForeignTravelTcs(input: ForeignTravelTcsInput): ForeignTravelTcsReport {
  const amt = Math.max(0, input.remittanceAmountInr);
  const prior = Math.max(0, input.priorRemittancesInCurrentFyInr ?? 0);
  const hasPan = input.hasPanFurnished ?? true;
  const purpose = input.remittancePurpose;

  let lowerRate = 0;
  let higherRate = 20.0;

  if (!hasPan) {
    lowerRate = 20.0;
    higherRate = 20.0;
  } else if (purpose === 'OVERSEAS_TOUR_PACKAGE') {
    lowerRate = 5.0; // 5% up to ₹7 Lakhs
    higherRate = 20.0; // 20% above ₹7 Lakhs
  } else if (purpose === 'EDUCATION_LOAN_SEC_80E') {
    lowerRate = 0;
    higherRate = 0.5; // 0.5% above ₹7L
  } else if (purpose === 'EDUCATION_SELF_OR_MEDICAL') {
    lowerRate = 0;
    higherRate = 5.0; // 5% above ₹7L
  } else {
    // OTHER_LRS_PURPOSES
    lowerRate = 0;
    higherRate = 20.0; // 20% above ₹7L
  }

  // Calculate split across ₹7 Lakh threshold considering prior spending
  const thresholdLeft = Math.max(0, SEC_206C_1G_THRESHOLD_INR - prior);
  const inLowerTier = Math.min(amt, thresholdLeft);
  const inHigherTier = Math.max(0, amt - inLowerTier);

  const tcsLower = Math.round(inLowerTier * (lowerRate / 100));
  const tcsHigher = Math.round(inHigherTier * (higherRate / 100));
  const totalTcs = tcsLower + tcsHigher;

  return {
    remittanceAmountInr: amt,
    remittancePurpose: purpose,
    thresholdExemptionLimitInr: SEC_206C_1G_THRESHOLD_INR,
    applicableLowerTierTcsRatePct: lowerRate,
    applicableHigherTierTcsRatePct: higherRate,
    lowerTierAmountInr: inLowerTier,
    higherTierAmountInr: inHigherTier,
    totalTcsPayableInr: totalTcs,
    totalCashOutflowInr: amt + totalTcs,
    aisForm26AsCreditCategory: 'Section 206C(1G) LRS & Overseas Tour TCS',
    adjustmentAdvisory: totalTcs > 0
      ? `TCS of ₹${totalTcs.toLocaleString('en-IN')} will be collected upfront. This is 100% ADJUSTABLE against advance tax or fully refundable in your ITR filing!`
      : `₹0 TCS collected. Amount is completely within the statutory ₹7 Lakh exemption window.`,
  };
}
