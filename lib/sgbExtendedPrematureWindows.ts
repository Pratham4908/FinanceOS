/**
 * Feature 206: Sovereign Gold Bond (SGB) Premature Redemption 6th & 7th Year Window Coupon Day Precision
 * Reference: Government of India / RBI SGB Operational Guidelines & Section 47(viic) Income Tax Act.
 */

export interface SgbExtendedPrematureInput {
  trancheIssueDate: string; // ISO date e.g. "2017-10-23"
  unitsInGrams: number;
  issuePricePerGram: number; // e.g. ₹2,956
  ibja3DayAverageGoldPrice: number; // e.g. ₹7,650
  yearsHeldAtRequest: number; // e.g. 5.5, 6.0, 6.5, 7.0, 7.5
  isRequestWithinCouponNoticeWindow: boolean; // Submitted 10-30 days before coupon date
  fixedCouponRatePercent?: number; // 2.5% p.a.
}

export interface SgbExtendedPrematureResult {
  isEligibleForRbiWindow: boolean;
  couponNumber: number; // 10th (5.0y), 11th (5.5y), 12th (6.0y), 13th (6.5y), 14th (7.0y), 15th (7.5y)
  redemptionPricePerGram: number;
  grossGoldRedemptionProceeds: number;
  semiAnnualCouponInterestPaid: number;
  totalCashSettlement: number;
  capitalGainsTaxRate: number; // 0% under Section 47(viic)
  capitalGainsTaxPayable: number; // 0
  totalCapitalGainsExempted: number;
  regulatoryNotice: string;
}

export function evaluateSgbExtendedPrematureRedemption(
  input: SgbExtendedPrematureInput
): SgbExtendedPrematureResult {
  const {
    unitsInGrams,
    issuePricePerGram,
    ibja3DayAverageGoldPrice,
    yearsHeldAtRequest,
    isRequestWithinCouponNoticeWindow,
    fixedCouponRatePercent = 2.5,
  } = input;

  // Window valid only after completion of 5 years (i.e. >= 5.0 years) and before 8.0 years maturity
  const isValidYear = yearsHeldAtRequest >= 5.0 && yearsHeldAtRequest < 8.0;

  // Check if it corresponds to a semi-annual coupon date (multiples of 0.5 years)
  const isCouponDate = Math.abs(Math.round(yearsHeldAtRequest * 2) - yearsHeldAtRequest * 2) < 0.05;
  const couponNumber = Math.round(yearsHeldAtRequest * 2);

  if (!isValidYear || !isCouponDate) {
    return {
      isEligibleForRbiWindow: false,
      couponNumber: 0,
      redemptionPricePerGram: 0,
      grossGoldRedemptionProceeds: 0,
      semiAnnualCouponInterestPaid: 0,
      totalCashSettlement: 0,
      capitalGainsTaxRate: 12.5,
      capitalGainsTaxPayable: 0,
      totalCapitalGainsExempted: 0,
      regulatoryNotice:
        "Premature RBI redemption window is available strictly on coupon payment dates after 5 years (at 5.0, 5.5, 6.0, 6.5, 7.0, or 7.5 years). Outside these dates, bonds can only be traded on secondary stock exchanges.",
    };
  }

  if (!isRequestWithinCouponNoticeWindow) {
    return {
      isEligibleForRbiWindow: false,
      couponNumber,
      redemptionPricePerGram: 0,
      grossGoldRedemptionProceeds: 0,
      semiAnnualCouponInterestPaid: 0,
      totalCashSettlement: 0,
      capitalGainsTaxRate: 0,
      capitalGainsTaxPayable: 0,
      totalCapitalGainsExempted: 0,
      regulatoryNotice:
        "Notice window lapsed: The redemption request must be submitted to the bank/depository between 30 and 10 days prior to the coupon payment date.",
    };
  }

  const grossGoldProceeds = Math.round(unitsInGrams * ibja3DayAverageGoldPrice);
  const semiAnnualCoupon = Math.round(unitsInGrams * issuePricePerGram * (fixedCouponRatePercent / 100) * 0.5);
  const totalSettlement = grossGoldProceeds + semiAnnualCoupon;

  const totalCost = unitsInGrams * issuePricePerGram;
  const capitalGainsExempt = Math.max(0, grossGoldProceeds - totalCost);

  return {
    isEligibleForRbiWindow: true,
    couponNumber,
    redemptionPricePerGram: ibja3DayAverageGoldPrice,
    grossGoldRedemptionProceeds: grossGoldProceeds,
    semiAnnualCouponInterestPaid: semiAnnualCoupon,
    totalCashSettlement: totalSettlement,
    capitalGainsTaxRate: 0, // 0% under Section 47(viic)
    capitalGainsTaxPayable: 0,
    totalCapitalGainsExempted: capitalGainsExempt,
    regulatoryNotice: `Redemption sanctioned on Coupon Date #${couponNumber} (${yearsHeldAtRequest} years). Payout credited at 3-day IBJA gold average (₹${ibja3DayAverageGoldPrice}/g) plus semi-annual coupon. 100% capital gains tax exempt under Section 47(viic).`,
  };
}

