export interface SpecialAllowancesInput {
  numberOfChildren: number; // 0, 1, 2, or more (exemption capped at max 2)
  childrenLivingInHostelCount?: number; // max 2
  isPhysicallyChallenged?: boolean;
  actualCeaReceivedInr?: number; // Annual
  actualHostelAllowanceReceivedInr?: number;
  taxSlabRatePct?: number; // e.g. 30%
}

export interface SpecialAllowancesReport {
  eligibleChildrenCount: number;
  annualEducationAllowanceExemptInr: number; // ₹100/mo * 12 * children (max 2)
  annualHostelAllowanceExemptInr: number; // ₹300/mo * 12 * children (max 2)
  annualTransportAllowanceExemptInr: number; // ₹3,200/mo for divyang employees
  totalAnnualExemptionInr: number;
  taxSavedInr: number;
  regimeApplicability: string;
}

export const CEA_MONTHLY_PER_CHILD_INR = 100;
export const HOSTEL_MONTHLY_PER_CHILD_INR = 300;
export const DIVYANG_TRANSPORT_MONTHLY_INR = 3200;
export const MAX_CHILDREN_CAP = 2;

/**
 * Calculates Section 10(14) Rule 2BB Special Allowances Exemption
 * (Children Education Allowance, Hostel Subsidy, Divyang Transport).
 */
export function calculateSpecialAllowances10_14(input: SpecialAllowancesInput): SpecialAllowancesReport {
  const children = Math.min(MAX_CHILDREN_CAP, Math.max(0, input.numberOfChildren));
  const hostelChildren = Math.min(MAX_CHILDREN_CAP, Math.max(0, input.childrenLivingInHostelCount ?? 0));
  const slabRate = ((input.taxSlabRatePct ?? 30) / 100) * 1.04;

  const annualCeaLimit = children * CEA_MONTHLY_PER_CHILD_INR * 12;
  const actualCea = input.actualCeaReceivedInr ?? annualCeaLimit;
  const exemptCea = Math.min(actualCea, annualCeaLimit);

  const annualHostelLimit = hostelChildren * HOSTEL_MONTHLY_PER_CHILD_INR * 12;
  const actualHostel = input.actualHostelAllowanceReceivedInr ?? annualHostelLimit;
  const exemptHostel = Math.min(actualHostel, annualHostelLimit);

  const exemptTransport = input.isPhysicallyChallenged ? DIVYANG_TRANSPORT_MONTHLY_INR * 12 : 0;

  const totalExempt = exemptCea + exemptHostel + exemptTransport;
  const taxSaved = Math.round(totalExempt * slabRate);

  return {
    eligibleChildrenCount: children,
    annualEducationAllowanceExemptInr: exemptCea,
    annualHostelAllowanceExemptInr: exemptHostel,
    annualTransportAllowanceExemptInr: exemptTransport,
    totalAnnualExemptionInr: totalExempt,
    taxSavedInr: taxSaved,
    regimeApplicability: 'Claimable under Old Tax Regime under Section 10(14) & Rule 2BB.',
  };
}

