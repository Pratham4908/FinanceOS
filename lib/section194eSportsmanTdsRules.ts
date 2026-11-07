/**
 * Feature 274: Section 194E 20% TDS on Payments to Non-Resident Sportsmen, Sports Associations, or Entertainers
 * Reference: Section 194E, Section 115BBA of Income Tax Act 1961.
 */

export interface Section194eInput {
  grossPaymentAmount: number; // e.g. ₹25,00,000 (match fee, performance award, advertisement)
  payeeType: 'NON_RESIDENT_SPORTSMAN' | 'NON_RESIDENT_SPORTS_ASSOCIATION' | 'NON_RESIDENT_ENTERTAINER';
  isPayeeIndianCitizen: boolean; // Must be false for 194E
  incomeType: 'GAME_OR_SPORT_PARTICIPATION' | 'ADVERTISEMENT_OR_ENDORSEMENT' | 'COLUMN_OR_ARTICLE_CONTRIBUTION';
  hasValidPan: boolean;
  surchargePercent?: number; // e.g. 0%, 10%, 15%
}

export interface Section194eResult {
  isTdsApplicable: boolean;
  statutoryBaseRatePercent: number; // 20.0%
  applicableCessPercent: number; // 4%
  effectiveTdsRatePercent: number; // 20.8% (or higher with surcharge)
  tdsAmountToDeduct: number;
  netPayoutToNonResident: number;
  complianceFilingForm: 'FORM_27Q' | 'INAPPLICABLE';
  complianceGuidance: string;
}

export function calculateSection194eTds(input: Section194eInput): Section194eResult {
  const {
    grossPaymentAmount,
    payeeType,
    isPayeeIndianCitizen,
    incomeType,
    hasValidPan,
    surchargePercent = 0,
  } = input;

  // Section 194E applies only to non-residents who are NOT citizens of India
  if (isPayeeIndianCitizen) {
    return {
      isTdsApplicable: false,
      statutoryBaseRatePercent: 0,
      applicableCessPercent: 0,
      effectiveTdsRatePercent: 0,
      tdsAmountToDeduct: 0,
      netPayoutToNonResident: grossPaymentAmount,
      complianceFilingForm: 'INAPPLICABLE',
      complianceGuidance:
        'Payee is an Indian Citizen. Section 194E does not apply; resident TDS provisions (such as Section 194J/194C) apply instead.',
    };
  }

  // Section 194E base rate is 20%
  const baseRate = 20.0;
  // Surcharge and Cess (4%)
  const rateWithSurcharge = baseRate * (1 + surchargePercent / 100);
  const effectiveRate = Math.round(rateWithSurcharge * 1.04 * 100) / 100; // includes 4% cess

  // If no PAN, Section 206AA rate is higher of 20% or statutory rate (here 20.8% exceeds 20%)
  const finalRate = hasValidPan ? effectiveRate : Math.max(20.8, effectiveRate);
  const tdsAmount = Math.round((grossPaymentAmount * finalRate) / 100);
  const netPayout = grossPaymentAmount - tdsAmount;

  return {
    isTdsApplicable: true,
    statutoryBaseRatePercent: baseRate,
    applicableCessPercent: 4.0,
    effectiveTdsRatePercent: finalRate,
    tdsAmountToDeduct: tdsAmount,
    netPayoutToNonResident: netPayout,
    complianceFilingForm: 'FORM_27Q',
    complianceGuidance: `Section 194E Withholding Mandatory: 20% base tax + 4% cess (${finalRate}% effective rate) requires deducting ₹${tdsAmount.toLocaleString()} from payment of ₹${grossPaymentAmount.toLocaleString()} to ${payeeType.replace(/_/g, ' ')}. Remit via Challan ITNS 281 and report in Form 27Q.`,
  };
}

