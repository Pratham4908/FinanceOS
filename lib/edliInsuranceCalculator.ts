export interface EdliInsuranceInput {
  monthlyBasicPlusDaInr: number; // e.g. ₹25,000 (statutory ceiling ₹15,000 applied)
  averageEpfBalancePast12MonthsInr: number; // e.g. ₹4,00,000
  serviceDurationMonths: number; // >= 12 months for minimum ₹2.5L guarantee
}

export interface EdliInsuranceReport {
  monthlyBasicSalaryInr: number;
  statutoryCappedWageInr: number; // Max ₹15,000
  wageMultiplierComponentInr: number; // 35 * wage (Max ₹5,25,000)
  pfBalanceBonusComponentInr: number; // 50% of PF balance (Max ₹1,75,000)
  grossCalculatedPayoutInr: number;
  finalAssuredCoverInr: number; // Clamped between ₹2,50,000 and ₹7,00,000
  minimumCoverGuaranteeApplied: boolean;
  maximumCoverCapApplied: boolean;
  statutoryPremiumCostToEmployeeInr: number; // ₹0 (Employer pays 0.5%)
  nomineeClaimForm: string; // Form 5IF
  statutoryAdvisory: string;
}

export const EDLI_STATUTORY_WAGE_CAP_INR = 15000;
export const EDLI_WAGE_MULTIPLIER = 35;
export const EDLI_MAX_BONUS_INR = 175000;
export const EDLI_MAX_COVER_INR = 700000;
export const EDLI_MIN_COVER_INR = 250000;

/**
 * Calculates EPFO Employees' Deposit-Linked Insurance (EDLI) Scheme life cover (up to ₹7,00,000),
 * automatic at zero premium cost to all active EPF contributors.
 */
export function calculateEdliCover(input: EdliInsuranceInput): EdliInsuranceReport {
  const wage = Math.max(1000, input.monthlyBasicPlusDaInr);
  const cappedWage = Math.min(EDLI_STATUTORY_WAGE_CAP_INR, wage);
  const epfBal = Math.max(0, input.averageEpfBalancePast12MonthsInr);
  const serviceMonths = Math.max(1, input.serviceDurationMonths);

  // Part A: 35 x wage
  const partA = cappedWage * EDLI_WAGE_MULTIPLIER;

  // Part B: 50% of average EPF balance (max ₹1,75,000)
  const partB = Math.min(EDLI_MAX_BONUS_INR, Math.round(epfBal * 0.50));

  const gross = partA + partB;

  let finalCover = gross;
  let isMinApplied = false;
  let isMaxApplied = false;

  // Minimum guarantee ₹2.5L if service >= 12 months
  if (serviceMonths >= 12 && finalCover < EDLI_MIN_COVER_INR) {
    finalCover = EDLI_MIN_COVER_INR;
    isMinApplied = true;
  }

  // Maximum cap ₹7.0L
  if (finalCover > EDLI_MAX_COVER_INR) {
    finalCover = EDLI_MAX_COVER_INR;
    isMaxApplied = true;
  }

  return {
    monthlyBasicSalaryInr: wage,
    statutoryCappedWageInr: cappedWage,
    wageMultiplierComponentInr: partA,
    pfBalanceBonusComponentInr: partB,
    grossCalculatedPayoutInr: gross,
    finalAssuredCoverInr: finalCover,
    minimumCoverGuaranteeApplied: isMinApplied,
    maximumCoverCapApplied: isMaxApplied,
    statutoryPremiumCostToEmployeeInr: 0,
    nomineeClaimForm: 'EPFO Composite Claim Form (Death) / Form 5IF',
    statutoryAdvisory: `Active EPF membership provides ₹${finalCover.toLocaleString('en-IN')} sovereign life cover to nominees at ZERO employee cost (100% funded by employer EDLI contribution). Claimable via Form 5IF.`,
  };
}
