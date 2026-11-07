/**
 * Feature 271: Sovereign Gold Bond (SGB) Capital Loss Offsetting on Secondary Market Sale
 * Reference: Section 70, Section 71, Section 74, Section 80, Section 47(viic) of Income Tax Act 1961.
 */

export interface SgbCapitalLossInput {
  secondaryMarketSalePriceTotal: number; // e.g. ₹3,20,000
  originalPurchaseCostTotal: number; // e.g. ₹3,60,000 (Loss = ₹40,000)
  holdingPeriodMonths: number; // e.g. 10 months (STCL) or 24 months (LTCL)
  isSaleViaStockExchangeSecondaryMarket: boolean; // Must be true; RBI redemption loss is inadmissible
  currentYearOtherStcg: number; // Other short-term gains (equity, debt)
  currentYearOtherLtcg: number; // Other long-term gains (real estate, equity LTCG)
  isItrFiledOnOrBeforeDueDateSec139_1: boolean;
}

export interface SgbCapitalLossResult {
  isLossAdmissibleUnderIncomeTax: boolean;
  lossType: 'SHORT_TERM_CAPITAL_LOSS' | 'LONG_TERM_CAPITAL_LOSS' | 'INADMISSIBLE_EXEMPT_LOSS';
  grossCapitalLossIncurred: number;
  lossSetOffAgainstStcg: number;
  lossSetOffAgainstLtcg: number;
  totalLossSetOffInCurrentAy: number;
  unabsorbedLossToCarryForward: number;
  eligibleCarryForwardYears: number; // 8 years under Section 74
  isCarryForwardPermittedUnderSection80: boolean;
  complianceGuidance: string;
}

export function evaluateSgbCapitalLossSetoff(input: SgbCapitalLossInput): SgbCapitalLossResult {
  const {
    secondaryMarketSalePriceTotal,
    originalPurchaseCostTotal,
    holdingPeriodMonths,
    isSaleViaStockExchangeSecondaryMarket,
    currentYearOtherStcg,
    currentYearOtherLtcg,
    isItrFiledOnOrBeforeDueDateSec139_1,
  } = input;

  const rawLoss = Math.max(0, originalPurchaseCostTotal - secondaryMarketSalePriceTotal);

  if (rawLoss === 0) {
    return {
      isLossAdmissibleUnderIncomeTax: false,
      lossType: 'INADMISSIBLE_EXEMPT_LOSS',
      grossCapitalLossIncurred: 0,
      lossSetOffAgainstStcg: 0,
      lossSetOffAgainstLtcg: 0,
      totalLossSetOffInCurrentAy: 0,
      unabsorbedLossToCarryForward: 0,
      eligibleCarryForwardYears: 0,
      isCarryForwardPermittedUnderSection80: false,
      complianceGuidance: 'No capital loss incurred on this transaction.',
    };
  }

  // Nuance: Loss on RBI redemption is not allowable because RBI redemption is exempt under Section 47(viic)
  if (!isSaleViaStockExchangeSecondaryMarket) {
    return {
      isLossAdmissibleUnderIncomeTax: false,
      lossType: 'INADMISSIBLE_EXEMPT_LOSS',
      grossCapitalLossIncurred: rawLoss,
      lossSetOffAgainstStcg: 0,
      lossSetOffAgainstLtcg: 0,
      totalLossSetOffInCurrentAy: 0,
      unabsorbedLossToCarryForward: 0,
      eligibleCarryForwardYears: 0,
      isCarryForwardPermittedUnderSection80: false,
      complianceGuidance:
        'Loss Inadmissible: Losses arising on sovereign redemption with RBI cannot be claimed or set off against taxable gains because income from that source is 100% exempt under Section 47(viic).',
    };
  }

  // Listed SGB holding period threshold: 12 months (Finance (No. 2) Act 2024 standardized)
  const isShortTerm = holdingPeriodMonths <= 12;
  const lossType = isShortTerm ? 'SHORT_TERM_CAPITAL_LOSS' : 'LONG_TERM_CAPITAL_LOSS';

  let setOffAgainstStcg = 0;
  let setOffAgainstLtcg = 0;
  let remainingLoss = rawLoss;

  if (isShortTerm) {
    // STCL can be set off against STCG first, then LTCG under Section 70(2)
    setOffAgainstStcg = Math.min(remainingLoss, currentYearOtherStcg);
    remainingLoss -= setOffAgainstStcg;

    setOffAgainstLtcg = Math.min(remainingLoss, currentYearOtherLtcg);
    remainingLoss -= setOffAgainstLtcg;
  } else {
    // LTCL can ONLY be set off against LTCG under Section 70(3)
    setOffAgainstLtcg = Math.min(remainingLoss, currentYearOtherLtcg);
    remainingLoss -= setOffAgainstLtcg;
  }

  const totalSetOff = setOffAgainstStcg + setOffAgainstLtcg;
  const canCarryForward = isItrFiledOnOrBeforeDueDateSec139_1;
  const unabsorbed = canCarryForward ? remainingLoss : 0;

  let guidance = '';
  if (!canCarryForward && remainingLoss > 0) {
    guidance = `Section 80 Bar: Unabsorbed loss of ₹${remainingLoss.toLocaleString()} FORFEITED because ITR was not filed before Section 139(1) due date.`;
  } else if (remainingLoss > 0) {
    guidance = `Loss Set-Off & Carry Forward: ₹${totalSetOff.toLocaleString()} set off against current gains. Balance ₹${remainingLoss.toLocaleString()} carried forward for up to 8 Assessment Years under Section 74 in Schedule CFL.`;
  } else {
    guidance = `100% Set-Off Achieved: Total SGB capital loss of ₹${rawLoss.toLocaleString()} fully set off against current year taxable capital gains.`;
  }

  return {
    isLossAdmissibleUnderIncomeTax: true,
    lossType,
    grossCapitalLossIncurred: rawLoss,
    lossSetOffAgainstStcg: setOffAgainstStcg,
    lossSetOffAgainstLtcg: setOffAgainstLtcg,
    totalLossSetOffInCurrentAy: totalSetOff,
    unabsorbedLossToCarryForward: unabsorbed,
    eligibleCarryForwardYears: canCarryForward ? 8 : 0,
    isCarryForwardPermittedUnderSection80: canCarryForward,
    complianceGuidance: guidance,
  };
}

