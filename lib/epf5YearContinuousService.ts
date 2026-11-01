/**
 * Feature 192: Employee Provident Fund (EPF) 5-Year Continuous Service TDS Sentinel (Section 192A)
 * Reference: Section 192A and Rule 8 of Fourth Schedule (Part A) of Income Tax Act 1961.
 */

export type ServiceTerminationReason =
  | "NORMAL_RESIGNATION"
  | "ILL_HEALTH"
  | "CONTRACTION_OR_DISCONTINUANCE_OF_BUSINESS"
  | "OTHER_REASONS_BEYOND_EMPLOYEE_CONTROL";

export interface EpfContinuousServiceInput {
  totalServiceMonths: number;
  epfWithdrawalAmount: number;
  reasonForTermination: ServiceTerminationReason;
  hasValidPan: boolean;
  hasSubmittedForm15G15H: boolean;
}

export interface EpfContinuousServiceResult {
  isTdsApplicable: boolean;
  isWithdrawalTaxExempt: boolean;
  serviceCompletedYears: number;
  isContinuousServiceExemptionSatisfied: boolean;
  tdsRate: number; // 0%, 10%, or MMR (30% + cess)
  tdsAmount: number;
  netPayoutToEmployee: number;
  statutoryReason: string;
}

const SECTION_192A_THRESHOLD = 50000; // ₹50,000 threshold

export function evaluateEpf5YearContinuousServiceTds(
  input: EpfContinuousServiceInput
): EpfContinuousServiceResult {
  const {
    totalServiceMonths,
    epfWithdrawalAmount,
    reasonForTermination,
    hasValidPan,
    hasSubmittedForm15G15H,
  } = input;

  const serviceCompletedYears = Number((totalServiceMonths / 12).toFixed(1));

  // Condition 1: 5 or more continuous years of service (including transferred balances from past employers)
  if (totalServiceMonths >= 60) {
    return {
      isTdsApplicable: false,
      isWithdrawalTaxExempt: true,
      serviceCompletedYears,
      isContinuousServiceExemptionSatisfied: true,
      tdsRate: 0,
      tdsAmount: 0,
      netPayoutToEmployee: epfWithdrawalAmount,
      statutoryReason:
        "Full tax exemption satisfied under Rule 8 of Part A (Fourth Schedule) due to >= 5 years continuous service.",
    };
  }

  // Condition 2: Continuous service under 5 years, BUT termination caused by ill-health or employer closure
  if (
    reasonForTermination === "ILL_HEALTH" ||
    reasonForTermination === "CONTRACTION_OR_DISCONTINUANCE_OF_BUSINESS" ||
    reasonForTermination === "OTHER_REASONS_BEYOND_EMPLOYEE_CONTROL"
  ) {
    return {
      isTdsApplicable: false,
      isWithdrawalTaxExempt: true,
      serviceCompletedYears,
      isContinuousServiceExemptionSatisfied: true,
      tdsRate: 0,
      tdsAmount: 0,
      netPayoutToEmployee: epfWithdrawalAmount,
      statutoryReason:
        "Exempted from tax and Section 192A TDS because termination occurred due to health/business discontinuance beyond employee control.",
    };
  }

  // Condition 3: Normal resignation with service < 5 years, BUT total withdrawal is under ₹50,000
  if (epfWithdrawalAmount < SECTION_192A_THRESHOLD) {
    return {
      isTdsApplicable: false,
      isWithdrawalTaxExempt: false, // Taxable in ITR, but no TDS under 192A threshold
      serviceCompletedYears,
      isContinuousServiceExemptionSatisfied: false,
      tdsRate: 0,
      tdsAmount: 0,
      netPayoutToEmployee: epfWithdrawalAmount,
      statutoryReason:
        "Withdrawal is under ₹50,000 threshold for Section 192A TDS. However, amount remains taxable in your annual ITR.",
    };
  }

  // Condition 4: Form 15G / 15H submitted with valid PAN
  if (hasSubmittedForm15G15H && hasValidPan) {
    return {
      isTdsApplicable: false,
      isWithdrawalTaxExempt: false,
      serviceCompletedYears,
      isContinuousServiceExemptionSatisfied: false,
      tdsRate: 0,
      tdsAmount: 0,
      netPayoutToEmployee: epfWithdrawalAmount,
      statutoryReason:
        "Zero TDS applied under Section 192A via Form 15G/15H declaration. Self-assessment tax applies in ITR.",
    };
  }

  // Condition 5: Taxable withdrawal >= ₹50,000 with < 5 years service
  // If PAN furnished: TDS is 10%. If PAN not furnished: Maximum Marginal Rate (MMR = 30% + cess = 31.2% or flat 30%)
  const tdsRate = hasValidPan ? 10 : 31.2;
  const tdsAmount = Math.round((epfWithdrawalAmount * tdsRate) / 100);

  return {
    isTdsApplicable: true,
    isWithdrawalTaxExempt: false,
    serviceCompletedYears,
    isContinuousServiceExemptionSatisfied: false,
    tdsRate,
    tdsAmount,
    netPayoutToEmployee: epfWithdrawalAmount - tdsAmount,
    statutoryReason: hasValidPan
      ? "10% TDS deducted under Section 192A due to < 5 years continuous service on withdrawal >= ₹50,000."
      : "Penal MMR TDS (31.2%) deducted under Section 192A due to missing PAN.",
  };
}
