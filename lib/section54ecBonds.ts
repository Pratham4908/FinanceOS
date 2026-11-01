export interface Section54ecInput {
  realEstateLtcgInr: number; // e.g. ₹50,00,000
  bondInvestmentAmountInr: number; // e.g. ₹50,00,000 (statutory limit ₹50 Lakhs)
  monthsSincePropertySale: number; // must be <= 6 months
  alternativeEquityMfCagrPct?: number; // e.g. 12% CAGR
  taxSlabRatePct?: number; // slab for coupon taxation (5.25% coupon is taxable)
}

export interface Section54ecReport {
  isEligibleWithin6Months: boolean;
  statutoryLimitInr: number; // ₹50,00,000
  eligibleBondInvestmentInr: number;
  immediateTaxSavedAt12_5PctInr: number;
  totalFiveYearBondInterestInr: number; // 5.25% p.a. for 5 years
  postTaxBondInterestInr: number;
  totalBondMaturityPlusInterestInr: number;
  // Opportunity cost if paying 12.5% tax upfront and investing 87.5% in Equity MF
  alternativeMfAfterTaxWealthInr: number;
  wealthDifferenceInr: number;
  recommendation: string;
}

export const SECTION_54EC_MAX_CAP = 5000000; // ₹50 Lakhs statutory limit
export const SECTION_54EC_COUPON_RATE = 0.0525; // 5.25% p.a. sovereign AAA

/**
 * Evaluates Section 54EC Capital Gains Bonds (REC / PFC / NHAI / IRFC) vs Alternative Investment Arbitrage.
 */
export function calculateSection54ecBonds(input: Section54ecInput): Section54ecReport {
  const ltcg = Math.max(0, input.realEstateLtcgInr);
  const rawBond = Math.max(0, input.bondInvestmentAmountInr);
  const isEligible = input.monthsSincePropertySale <= 6;
  const eligibleBond = isEligible ? Math.min(SECTION_54EC_MAX_CAP, Math.min(ltcg, rawBond)) : 0;

  const immediateTaxSaved = Math.round(eligibleBond * 0.125); // 12.5% LTCG saved

  // 54EC Bonds: 5.25% annual simple interest paid annually for 5 years. Principal returned at year 5.
  const slabRate = (input.taxSlabRatePct ?? 30) / 100 * 1.04;
  const annualGrossCoupon = Math.round(eligibleBond * SECTION_54EC_COUPON_RATE);
  const total5YrGrossCoupon = annualGrossCoupon * 5;
  const total5YrPostTaxCoupon = Math.round(total5YrGrossCoupon * (1 - slabRate));
  const totalBondWealth = eligibleBond + total5YrPostTaxCoupon;

  // Alternative Strategy: Pay 12.5% tax now, invest net (87.5%) into equity mutual fund at 12% CAGR for 5 years
  const netInvestedInMf = eligibleBond - immediateTaxSaved;
  const mfCagr = (input.alternativeEquityMfCagrPct ?? 12) / 100;
  const mfGrossCorpus = netInvestedInMf * Math.pow(1 + mfCagr, 5);
  const mfGains = mfGrossCorpus - netInvestedInMf;
  const mfLtcgTax = Math.round(Math.max(0, mfGains - 125000) * 0.125);
  const mfNetCorpus = Math.round(mfGrossCorpus - mfLtcgTax);

  const diff = mfNetCorpus - totalBondWealth;

  let recommendation = "";
  if (!isEligible) {
    recommendation = "Ineligible: Investment must be made within exactly 6 months of property transfer.";
  } else if (diff > 0) {
    recommendation = `Paying ₹${immediateTaxSaved.toLocaleString("en-IN")} tax now and investing in 12% Equity MF yields ₹${Math.round(diff).toLocaleString("en-IN")} more wealth over 5 years than locking into 5.25% taxable bonds.`;
  } else {
    recommendation = "Section 54EC bonds provide guaranteed capital protection and 100% tax exemption.";
  }

  return {
    isEligibleWithin6Months: isEligible,
    statutoryLimitInr: SECTION_54EC_MAX_CAP,
    eligibleBondInvestmentInr: eligibleBond,
    immediateTaxSavedAt12_5PctInr: immediateTaxSaved,
    totalFiveYearBondInterestInr: total5YrGrossCoupon,
    postTaxBondInterestInr: total5YrPostTaxCoupon,
    totalBondMaturityPlusInterestInr: totalBondWealth,
    alternativeMfAfterTaxWealthInr: mfNetCorpus,
    wealthDifferenceInr: diff,
    recommendation,
  };
}

