export interface FrsbBondInput {
  investmentAmountInr: number; // e.g. ₹5,00,000 (No upper cap!)
  baseNscRatePct?: number; // NSC prevailing rate e.g. 7.70%
  spreadPct?: number; // 0.35% (35 bps)
  investorAgeYears?: number; // e.g. 65 for senior citizen premature redemption rights
  taxSlabRatePct?: number; // e.g. 30%
}

export interface FrsbBondReport {
  principalInr: number;
  currentCouponRatePct: number; // NSC + 35 bps (currently 8.05%)
  semiAnnualInterestInr: number; // Paid every 1st Jan & 1st July
  annualGrossInterestInr: number;
  annualNetPostTaxInr: number;
  tdsApplicable: boolean; // Applicable if interest > ₹10,000 per FY
  lockInYears: number;
  prematureRedemptionEligibleAfterYears: number;
  couponResetDates: string[];
  safetyRating: string;
}

export const FRSB_SPREAD_PCT = 0.35;
export const FRSB_DEFAULT_NSC_RATE_PCT = 7.70;
export const FRSB_TENURE_YEARS = 7;

/**
 * Calculates interest, coupon resets, and premature redemption rules for
 * Reserve Bank of India Floating Rate Savings Bonds (FRSB 2020 Taxable).
 */
export function calculateFrsbBond(input: FrsbBondInput): FrsbBondReport {
  const principal = Math.max(1000, input.investmentAmountInr);
  const nscRate = input.baseNscRatePct ?? FRSB_DEFAULT_NSC_RATE_PCT;
  const spread = input.spreadPct ?? FRSB_SPREAD_PCT;
  const couponRatePct = Number((nscRate + spread).toFixed(2)); // 8.05%
  const couponRate = couponRatePct / 100;
  const slabRate = ((input.taxSlabRatePct ?? 30) / 100) * 1.04;

  const annualGross = Math.round(principal * couponRate);
  const semiAnnualInterest = Math.round(annualGross / 2);
  const annualTax = Math.round(annualGross * slabRate);
  const annualNet = annualGross - annualTax;

  const age = input.investorAgeYears ?? 35;
  let prematureEligibleYears = FRSB_TENURE_YEARS;
  if (age >= 80) {
    prematureEligibleYears = 4;
  } else if (age >= 70) {
    prematureEligibleYears = 5;
  } else if (age >= 60) {
    prematureEligibleYears = 6;
  }

  return {
    principalInr: principal,
    currentCouponRatePct: couponRatePct,
    semiAnnualInterestInr: semiAnnualInterest,
    annualGrossInterestInr: annualGross,
    annualNetPostTaxInr: annualNet,
    tdsApplicable: annualGross > 10000,
    lockInYears: FRSB_TENURE_YEARS,
    prematureRedemptionEligibleAfterYears: prematureEligibleYears,
    couponResetDates: ["January 1st", "July 1st"],
    safetyRating: "100% Sovereign backing by Government of India via RBI Ledger.",
  };
}

