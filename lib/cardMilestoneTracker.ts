export interface CardMilestoneConfig {
  cardName: string;
  annualFeeInr: number; // e.g. ₹2,500
  feeWaiverThresholdInr: number; // e.g. ₹3,00,000
  currentYearSpendInr: number; // e.g. ₹2,65,000
  bonusVoucherThresholdInr?: number; // e.g. ₹4,00,000
  bonusVoucherValueInr?: number; // e.g. ₹5,000
  anniversaryCycleDaysRemaining: number; // e.g. 35 days
}

export interface CardMilestoneReport {
  cardName: string;
  currentSpendInr: number;
  feeWaiverThresholdInr: number;
  isFeeWaiverAchieved: boolean;
  remainingSpendForFeeWaiverInr: number;
  progressPercentage: number;
  daysRemaining: number;
  dailySpendNeededToHitWaiverInr: number;
  totalFinancialValueAtRiskInr: number; // annual fee + potential bonus voucher
  statusVerdict: "Fee Waiver Achieved! 🏆" | "Within Striking Distance 🎯" | "Milestone In Progress";
}

export function calculateCardMilestoneProgress(config: CardMilestoneConfig): CardMilestoneReport {
  const spend = Math.max(0, config.currentYearSpendInr);
  const threshold = Math.max(1, config.feeWaiverThresholdInr);
  const fee = Math.max(0, config.annualFeeInr);
  const days = Math.max(1, config.anniversaryCycleDaysRemaining);

  const isAchieved = spend >= threshold;
  const remaining = Math.max(0, threshold - spend);
  const progressPct = Number((Math.min(100, (spend / threshold) * 100)).toFixed(1));
  const dailyNeeded = isAchieved ? 0 : Math.round(remaining / days);

  const voucherVal = config.bonusVoucherValueInr || 0;
  const valueAtRisk = isAchieved ? 0 : fee + (spend >= (config.bonusVoucherThresholdInr || threshold) ? 0 : voucherVal);

  let status: CardMilestoneReport["statusVerdict"] = "Milestone In Progress";
  if (isAchieved) {
    status = "Fee Waiver Achieved! 🏆";
  } else if (progressPct >= 80.0) {
    status = "Within Striking Distance 🎯";
  }

  return {
    cardName: config.cardName,
    currentSpendInr: spend,
    feeWaiverThresholdInr: threshold,
    isFeeWaiverAchieved: isAchieved,
    remainingSpendForFeeWaiverInr: remaining,
    progressPercentage: progressPct,
    daysRemaining: days,
    dailySpendNeededToHitWaiverInr: dailyNeeded,
    totalFinancialValueAtRiskInr: valueAtRisk,
    statusVerdict: status,
  };
}

