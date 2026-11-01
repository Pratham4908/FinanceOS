export type BusinessType = "services_freelancing" | "goods_trading";

export interface GstThresholdConfig {
  currentFinancialYearTurnoverInr: number; // e.g. ₹16,50,000
  businessType: BusinessType;
  isSpecialCategoryState?: boolean; // NE states, Uttarakhand, etc.
}

export interface GstThresholdReport {
  currentTurnoverInr: number;
  statutoryThresholdLimitInr: number; // ₹20L for services, ₹40L for goods
  remainingTurnoverBeforeMandatoryGstInr: number;
  thresholdConsumedPercentage: number;
  isRegistrationMandatory: boolean;
  isApproachingThresholdAlert: boolean; // >= 80% consumed
  recommendedAction: string;
}

export function monitorGstThreshold(config: GstThresholdConfig): GstThresholdReport {
  const turnover = Math.max(0, config.currentFinancialYearTurnoverInr);
  const isServices = config.businessType === "services_freelancing";
  const isSpecial = config.isSpecialCategoryState === true;

  // Thresholds:
  // Services: ₹20 Lakhs (Normal) / ₹10 Lakhs (Special)
  // Goods: ₹40 Lakhs (Normal) / ₹20 Lakhs (Special)
  let threshold = 2000000;
  if (isServices) {
    threshold = isSpecial ? 1000000 : 2000000;
  } else {
    threshold = isSpecial ? 2000000 : 4000000;
  }

  const isMandatory = turnover >= threshold;
  const remaining = Math.max(0, threshold - turnover);
  const consumedPct = Number((Math.min(100, (turnover / threshold) * 100)).toFixed(1));
  const isApproaching = !isMandatory && consumedPct >= 80.0;

  let action = "Turnover comfortably below GST threshold. No registration required.";
  if (isMandatory) {
    action = "🚨 MANDATORY REGISTRATION: You have crossed the statutory threshold! Apply for GSTIN on gst.gov.in within 30 days to avoid Section 122 penalties.";
  } else if (isApproaching) {
    action = `⚠️ Threshold Alert: You have used ${consumedPct}% of your limit. Only ₹${remaining.toLocaleString("en-IN")} buffer remaining. Prepare documents for GST registration.`;
  }

  return {
    currentTurnoverInr: turnover,
    statutoryThresholdLimitInr: threshold,
    remainingTurnoverBeforeMandatoryGstInr: remaining,
    thresholdConsumedPercentage: consumedPct,
    isRegistrationMandatory: isMandatory,
    isApproachingThresholdAlert: isApproaching,
    recommendedAction: action,
  };
}

