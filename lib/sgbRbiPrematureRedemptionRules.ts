/**
 * Feature 302: Sovereign Gold Bond (SGB) Premature RBI Buyback Window (5th, 6th, 7th Year)
 * 
 * Statutory RBI SGB Scheme Operating Guidelines:
 * - Sovereign Gold Bonds have a statutory tenure of 8 years.
 * - Premature Encashment with RBI:
 *   - Permitted ONLY after completion of the 5th year from issue date.
 *   - Specifically exercisable on the interest payment dates in the 5th, 6th, and 7th year.
 *   - Since coupons are paid semi-annually, there are 6 distinct early exit windows:
 *     (Month 60, Month 66, Month 72, Month 78, Month 84, Month 90).
 * - Process & Notice Timeline:
 *   - The investor must submit a written/electronic request to the receiving office (bank, post office, or depository)
 *     at least 10 days prior to the next interest payment date.
 * - Redemption Price Formulation:
 *   - Simple average of closing price of gold of 999 purity published by the India Bullion and Jewellers
 *     Association Limited (IBJA) for the preceding three (3) working days.
 * - Section 47(viic) Complete Tax Exemption:
 *   - Section 47(viic) exempts capital gains arising on redemption of Sovereign Gold Bonds by an individual.
 *   - Crucially, this exemption applies NOT ONLY to the 8-year final maturity, but to ANY premature redemption
 *     conducted directly with the Reserve Bank of India (RBI) via the 5th, 6th, or 7th year window!
 */

export interface SgbRbiRedemptionInput {
  holdingMonthsElapsed: number; // e.g. 60, 66, 72, etc.
  quantityGrams: number;
  ibjaDay1ClosingPricePerGram: number;
  ibjaDay2ClosingPricePerGram: number;
  ibjaDay3ClosingPricePerGram: number;
  daysPriorToCouponSubmitted: number; // Must be >= 10 days
  originalIssuePricePerGram: number;
  isIndividualInvestor: boolean;
}

export interface SgbRbiRedemptionResult {
  isEligibleForRbiPrematureRedemption: boolean;
  isEligibleHoldingPeriod: boolean;
  isSufficientNoticeGiven: boolean;
  isRedemptionWindowMonth: boolean;
  rbiBenchmarkRedemptionPricePerGram: number;
  grossRedemptionPayout: number;
  capitalGainPerGram: number;
  totalCapitalGains: number;
  isCapitalGainTaxExemptUnder47viic: boolean;
  statutoryExemptionReference: string;
  disqualificationReasons: string[];
  operationalChecklist: string[];
}

export const SGB_MIN_PREMATURE_MONTHS = 60; // 5 years
export const SGB_MAX_TENURE_MONTHS = 96; // 8 years
export const SGB_PERMITTED_EXIT_MONTHS = [60, 66, 72, 78, 84, 90, 96];

export function evaluateSgbRbiPrematureRedemption(
  input: SgbRbiRedemptionInput
): SgbRbiRedemptionResult {
  const {
    holdingMonthsElapsed,
    quantityGrams,
    ibjaDay1ClosingPricePerGram,
    ibjaDay2ClosingPricePerGram,
    ibjaDay3ClosingPricePerGram,
    daysPriorToCouponSubmitted,
    originalIssuePricePerGram,
    isIndividualInvestor,
  } = input;

  const disqualificationReasons: string[] = [];
  const operationalChecklist: string[] = [];

  // Check 1: Minimum 5-year lock-in
  const isEligibleHoldingPeriod = holdingMonthsElapsed >= SGB_MIN_PREMATURE_MONTHS;
  if (!isEligibleHoldingPeriod) {
    disqualificationReasons.push(
      `Holding period is only ${holdingMonthsElapsed} months. Premature redemption with RBI is strictly permitted only after 5 years (60 months).`
    );
  }

  // Check 2: Semi-annual interest date window
  const isRedemptionWindowMonth = SGB_PERMITTED_EXIT_MONTHS.includes(holdingMonthsElapsed);
  if (!isRedemptionWindowMonth && isEligibleHoldingPeriod) {
    disqualificationReasons.push(
      `Month ${holdingMonthsElapsed} is not a coupon payment date. Early exit is allowed only on coupon dates (every 6 months: 60, 66, 72, 78, 84, 90, 96).`
    );
  }

  // Check 3: Notice timeline >= 10 days
  const isSufficientNoticeGiven = daysPriorToCouponSubmitted >= 10;
  if (!isSufficientNoticeGiven) {
    disqualificationReasons.push(
      `Notice given ${daysPriorToCouponSubmitted} days prior. RBI guidelines mandate submitting the early redemption request at least 10 days before coupon date.`
    );
  }

  // Check 4: IBJA 3-day average
  const validPrices = [
    ibjaDay1ClosingPricePerGram,
    ibjaDay2ClosingPricePerGram,
    ibjaDay3ClosingPricePerGram,
  ].filter((p) => p > 0);

  const avgPrice =
    validPrices.length > 0
      ? Math.round(validPrices.reduce((a, b) => a + b, 0) / validPrices.length)
      : Math.round(originalIssuePricePerGram * 1.5);

  const isEligible = disqualificationReasons.length === 0;

  const grossPayout = isEligible ? avgPrice * quantityGrams : 0;
  const gainPerGram = avgPrice - originalIssuePricePerGram;
  const totalGains = Math.max(0, gainPerGram * quantityGrams);

  // Section 47(viic) applies to individuals upon redemption with RBI
  const isTaxExempt = isIndividualInvestor;

  if (isEligible) {
    operationalChecklist.push(
      `RBI Redemption Price fixed at ₹${avgPrice.toLocaleString(
        "en-IN"
      )}/gm based on simple average of preceding 3 working days IBJA 999 gold rates.`
    );
    operationalChecklist.push(
      `Total gross maturity proceeds: ₹${grossPayout.toLocaleString(
        "en-IN"
      )} will be credited directly to registered bank account.`
    );
    if (isTaxExempt) {
      operationalChecklist.push(
        "Section 47(viic) Exemption: Entire capital gain of ₹" +
          totalGains.toLocaleString("en-IN") +
          " is 100% EXEMPT from income tax."
      );
    }
  }

  return {
    isEligibleForRbiPrematureRedemption: isEligible,
    isEligibleHoldingPeriod,
    isSufficientNoticeGiven,
    isRedemptionWindowMonth,
    rbiBenchmarkRedemptionPricePerGram: avgPrice,
    grossRedemptionPayout: grossPayout,
    capitalGainPerGram: gainPerGram,
    totalCapitalGains: totalGains,
    isCapitalGainTaxExemptUnder47viic: isTaxExempt,
    statutoryExemptionReference:
      "Section 47(viic) of the Income-tax Act, 1961: Capital gains arising on redemption of Sovereign Gold Bonds by an individual are completely exempt from tax.",
    disqualificationReasons,
    operationalChecklist,
  };
}

