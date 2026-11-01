export interface DonationItem {
  doneeName: string;
  donationCategory:
    | "100_pct_no_limit_pm_cares"
    | "50_pct_no_limit_memorial"
    | "100_pct_with_10pct_agi_limit_family_planning"
    | "50_pct_with_10pct_agi_limit_charitable_trust";
  donationAmountInr: number;
  isPaidInCash?: boolean; // Cash donations capped at ₹2,000 max eligible deduction
}

export interface Charity80gInput {
  donations: DonationItem[];
  adjustedGrossTotalIncomeInr: number; // e.g. ₹15,00,000
  taxSlabRatePct?: number; // 30% (+ 4% cess)
}

export interface Charity80gReport {
  totalDonationPaidInr: number;
  totalEligible80gDeductionInr: number;
  annualTaxSavedInr: number;
  disallowedCashDonationAmountInr: number;
  qualifyingLimit10PctAgiInr: number;
  itemizedSummary: {
    doneeName: string;
    amountPaidInr: number;
    eligibleDeductionInr: number;
  }[];
}

export const MAX_CASH_DONATION_ELIGIBLE_80G = 2000; // Cash > ₹2k gets ₹0 deduction!

/**
 * Calculates Section 80G Charitable Donations Tax Deductions.
 */
export function calculateCharity80gDeductions(input: Charity80gInput): Charity80gReport {
  const agi = Math.max(1, input.adjustedGrossTotalIncomeInr);
  const qualifyingLimit = agi * 0.10; // 10% of Adjusted Gross Total Income
  const slabRate = ((input.taxSlabRatePct ?? 30) / 100) * 1.04;

  let totalPaid = 0;
  let disallowedCash = 0;
  let noLimit100Deduction = 0;
  let noLimit50Deduction = 0;
  let withLimit100Eligible = 0;
  let withLimit50Eligible = 0;

  const itemized: Charity80gReport["itemizedSummary"] = [];

  for (const don of input.donations) {
    const amt = Math.max(0, don.donationAmountInr);
    totalPaid += amt;

    let validAmt = amt;
    if (don.isPaidInCash && amt > MAX_CASH_DONATION_ELIGIBLE_80G) {
      disallowedCash += amt;
      validAmt = 0; // entire deduction disallowed if cash > 2,000 under Section 80G(5D)
    }

    let ded = 0;
    if (don.donationCategory === "100_pct_no_limit_pm_cares") {
      ded = validAmt;
      noLimit100Deduction += validAmt;
    } else if (don.donationCategory === "50_pct_no_limit_memorial") {
      ded = Math.round(validAmt * 0.5);
      noLimit50Deduction += ded;
    } else if (don.donationCategory === "100_pct_with_10pct_agi_limit_family_planning") {
      withLimit100Eligible += validAmt;
      ded = validAmt; // will be capped by AGI pool below
    } else {
      withLimit50Eligible += validAmt;
      ded = Math.round(validAmt * 0.5);
    }

    itemized.push({
      doneeName: don.doneeName,
      amountPaidInr: amt,
      eligibleDeductionInr: ded,
    });
  }

  // Cap pool for with-limit categories
  const poolMax = Math.min(qualifyingLimit, withLimit100Eligible + withLimit50Eligible);
  const capped100 = Math.min(withLimit100Eligible, poolMax);
  const remainingPool = Math.max(0, poolMax - capped100);
  const capped50 = Math.min(withLimit50Eligible, remainingPool) * 0.5;

  const totalDeduction = Math.round(noLimit100Deduction + noLimit50Deduction + capped100 + capped50);
  const taxSaved = Math.round(totalDeduction * slabRate);

  return {
    totalDonationPaidInr: totalPaid,
    totalEligible80gDeductionInr: totalDeduction,
    annualTaxSavedInr: taxSaved,
    disallowedCashDonationAmountInr: disallowedCash,
    qualifyingLimit10PctAgiInr: Math.round(qualifyingLimit),
    itemizedSummary: itemized,
  };
}

