export interface LeaveEncashmentInput {
  monthlyBasicPlusDa: number; // e.g. ₹90,000
  completedYearsOfService: number; // e.g. 15 years
  accumulatedLeaveDaysBalance: number; // e.g. 180 days
  totalEncashmentReceivedInr: number; // e.g. ₹6,00,000
  isGovernmentEmployee?: boolean; // 100% exempt for central/state govt
}

export interface LeaveEncashmentReport {
  isGovernmentEmployee: boolean;
  totalEncashmentReceivedInr: number;
  statutoryLimitInr: number; // ₹25,00,000
  tenMonthsAverageSalaryInr: number;
  leaveBalanceCashEquivalentInr: number;
  exemptLeaveEncashmentInr: number;
  taxableLeaveEncashmentInr: number;
  taxSavedInr: number; // at 30% slab rate
}

export const STATUTORY_LEAVE_ENCASHMENT_CAP = 2500000; // ₹25 Lakhs limit under Section 10(10AA)

/**
 * Calculates Section 10(10AA) Leave Encashment Exemption upon Retirement/Separation.
 */
export function calculateLeaveEncashment(input: LeaveEncashmentInput): LeaveEncashmentReport {
  const isGovt = input.isGovernmentEmployee === true;
  const received = Math.max(0, input.totalEncashmentReceivedInr);
  const basic = Math.max(0, input.monthlyBasicPlusDa);
  const years = Math.max(0, input.completedYearsOfService);
  const leaveDays = Math.max(0, input.accumulatedLeaveDaysBalance);

  if (isGovt) {
    return {
      isGovernmentEmployee: true,
      totalEncashmentReceivedInr: received,
      statutoryLimitInr: Infinity,
      tenMonthsAverageSalaryInr: basic * 10,
      leaveBalanceCashEquivalentInr: received,
      exemptLeaveEncashmentInr: received, // 100% tax free for govt employees
      taxableLeaveEncashmentInr: 0,
      taxSavedInr: Math.round(received * 0.312),
    };
  }

  // Non-Govt Employee statutory calculation:
  // 1. Actual received
  // 2. Statutory limit: ₹25 Lakhs
  // 3. 10 months average salary
  const tenMonthsSalary = basic * 10;
  // 4. Leave equivalent based on 30 days/month
  const dailyRate = basic / 30;
  const maxEarnedLeaveAllowed = years * 30;
  const eligibleLeaveDays = Math.min(leaveDays, maxEarnedLeaveAllowed);
  const leaveEquivalent = Math.round(eligibleLeaveDays * dailyRate);

  const exemptAmount = Math.min(
    received,
    STATUTORY_LEAVE_ENCASHMENT_CAP,
    tenMonthsSalary,
    leaveEquivalent
  );
  const taxableAmount = Math.max(0, received - exemptAmount);
  const taxSaved = Math.round(exemptAmount * 0.312); // 30% + 4% cess

  return {
    isGovernmentEmployee: false,
    totalEncashmentReceivedInr: received,
    statutoryLimitInr: STATUTORY_LEAVE_ENCASHMENT_CAP,
    tenMonthsAverageSalaryInr: tenMonthsSalary,
    leaveBalanceCashEquivalentInr: leaveEquivalent,
    exemptLeaveEncashmentInr: exemptAmount,
    taxableLeaveEncashmentInr: taxableAmount,
    taxSavedInr: taxSaved,
  };
}

