export interface SovereignGreenBondInput {
  investmentAmountInr: number;
  tenorYears?: 5 | 10 | 30;
  conventionalGsecYieldPct?: number; // e.g. 7.18%
  greeniumBasisPoints?: number; // e.g. 4 bps discount
  taxSlabRatePct?: number; // e.g. 30%
}

export interface SovereignGreenBondReport {
  investmentAmountInr: number;
  tenorYears: number;
  sgrbCouponRatePct: number; // e.g. 7.14% (7.18% - 4 bps)
  greeniumSpreadBps: number;
  annualCouponPayoutInr: number;
  semiAnnualPayoutInr: number;
  netPostTaxAnnualIncomeInr: number;
  totalMaturityRepaymentInr: number;
  eligibleGreenSectors: string[];
  sovereignEsgSafety: string;
}

export const DEFAULT_GREENIUM_BPS = 4;
export const DEFAULT_10Y_GSEC_YIELD_PCT = 7.18;

/**
 * Calculates cashflow, yields, and greenium spread for Republic of India
 * Sovereign Green Bonds (SGrB) issued via RBI Retail Direct.
 */
export function calculateSovereignGreenBond(input: SovereignGreenBondInput): SovereignGreenBondReport {
  const p = Math.max(10000, input.investmentAmountInr);
  const tenor = input.tenorYears ?? 10;
  const gsecYield = input.conventionalGsecYieldPct ?? DEFAULT_10Y_GSEC_YIELD_PCT;
  const greeniumBps = input.greeniumBasisPoints ?? DEFAULT_GREENIUM_BPS;
  const greeniumPct = greeniumBps / 100;
  const sgrbYield = Number((gsecYield - greeniumPct).toFixed(2));
  const slabRate = ((input.taxSlabRatePct ?? 30) / 100) * 1.04;

  const annualCoupon = Math.round(p * (sgrbYield / 100));
  const semiAnnual = Math.round(annualCoupon / 2);
  const taxPayable = Math.round(annualCoupon * slabRate);
  const netAnnual = annualCoupon - taxPayable;

  return {
    investmentAmountInr: p,
    tenorYears: tenor,
    sgrbCouponRatePct: sgrbYield,
    greeniumSpreadBps: greeniumBps,
    annualCouponPayoutInr: annualCoupon,
    semiAnnualPayoutInr: semiAnnual,
    netPostTaxAnnualIncomeInr: netAnnual,
    totalMaturityRepaymentInr: p,
    eligibleGreenSectors: [
      'Solar & Wind Renewable Energy',
      'Electric Rail & Metro Infrastructure',
      'Afforestation & Wetland Conservation',
      'Energy Efficiency & Green Hydrogen',
    ],
    sovereignEsgSafety: 'Direct Central Government Sovereign Credit with Article 292 of Constitution backing.',
  };
}

