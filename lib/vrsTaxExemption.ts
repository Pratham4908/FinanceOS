export interface VrsInput {
  vrsCompensationReceivedInr: number; // e.g. ₹18,00,000
  employeeAgeYears: number; // Must be >= 40 (or 10 yrs service)
  completedYearsOfService: number; // e.g. 15 years
  lastDrawnMonthlySalaryInr: number; // Basic + DA (e.g. ₹80,000)
  monthsOfServiceRemaining: number; // e.g. 48 months
  hasClaimedVrsExemptionPreviously?: boolean; // Can only claim once in lifetime!
  taxSlabRatePct?: number; // e.g. 30%
}

export interface VrsReport {
  grossVrsCompensationInr: number;
  statutoryMaxExemptionInr: number; // ₹5,00,000
  rule2BaFormulaCapInr: number; // Min(3 mo * service, salary * remaining months)
  isEligibleForSection10_10C: boolean;
  eligibleExemptionAmountInr: number; // Min(Actual, ₹5L, Rule 2BA cap)
  taxableVrsCompensationInr: number;
  taxPayableAtSlabRateInr: number;
  netPostTaxVrsPayoutInr: number;
  statutoryAdvisory: string;
}

export const SEC_10_10C_MAX_CAP_INR = 500000;

/**
 * Calculates Section 10(10C) and Rule 2BA Voluntary Retirement Scheme (VRS)
 * golden handshake tax exemption (up to ₹5,00,000) and net severance payout.
 */
export function calculateVrsExemption(input: VrsInput): VrsReport {
  const gross = Math.max(0, input.vrsCompensationReceivedInr);
  const age = Math.max(18, input.employeeAgeYears);
  const service = Math.max(0, input.completedYearsOfService);
  const salary = Math.max(1000, input.lastDrawnMonthlySalaryInr);
  const remainingMonths = Math.max(0, input.monthsOfServiceRemaining);
  const claimedBefore = Boolean(input.hasClaimedVrsExemptionPreviously);
  const slabRate = ((input.taxSlabRatePct ?? 30) / 100) * 1.04;

  // Rule 2BA eligibility criteria: Age >= 40 OR service >= 10 years
  const meetsAgeOrService = age >= 40 || service >= 10;
  const isEligible = meetsAgeOrService && !claimedBefore;

  // Rule 2BA ceiling formula: Higher of:
  // 1) 3 months' salary * completed service years
  // 2) Salary * balance months of service remaining
  const cap1 = 3 * salary * service;
  const cap2 = salary * remainingMonths;
  const rule2BaMaxAllowed = Math.max(cap1, cap2);

  let exemption = 0;
  if (isEligible) {
    exemption = Math.min(gross, SEC_10_10C_MAX_CAP_INR, rule2BaMaxAllowed);
  }

  const taxable = Math.max(0, gross - exemption);
  const tax = Math.round(taxable * slabRate);
  const netPayout = gross - tax;

  let advice = "";
  if (!isEligible) {
    if (claimedBefore) {
      advice = `DISQUALIFIED: Section 10(10C) can only be claimed ONCE in a lifetime. 100% of ₹${gross.toLocaleString('en-IN')} is taxable at slab rate. Consider relief under Section 89.`;
    } else {
      advice = `DISQUALIFIED: Employee is under age 40 and has under 10 years of service (Rule 2BA criteria not met). 100% of severance is taxable.`;
    }
  } else {
    advice = `SECTION 10(10C) ACTIVE: ₹${exemption.toLocaleString('en-IN')} is 100% TAX-FREE. Balance ₹${taxable.toLocaleString('en-IN')} is taxed at slab rates. Net payout: ₹${netPayout.toLocaleString('en-IN')}.`;
  }

  return {
    grossVrsCompensationInr: gross,
    statutoryMaxExemptionInr: SEC_10_10C_MAX_CAP_INR,
    rule2BaFormulaCapInr: rule2BaMaxAllowed,
    isEligibleForSection10_10C: isEligible,
    eligibleExemptionAmountInr: exemption,
    taxableVrsCompensationInr: taxable,
    taxPayableAtSlabRateInr: tax,
    netPostTaxVrsPayoutInr: netPayout,
    statutoryAdvisory: advice,
  };
}
