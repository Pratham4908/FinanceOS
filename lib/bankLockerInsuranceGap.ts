export interface BankLockerInput {
  annualLockerRentInr: number; // e.g. ₹3,500
  estimatedValuablesInsideLockerInr: number; // e.g. ₹25,00,000 (gold, diamonds, documents)
  hasStandaloneValuableInsurance?: boolean; // private jewelry policy
}

export interface BankLockerInsuranceReport {
  annualLockerRentInr: number;
  totalValuablesInsideLockerInr: number;
  rbiStatutoryBankLiabilityCapInr: number; // exactly 100x annual rent under RBI Master Circular 2023
  uncoveredRiskGapInr: number; // Valuables - 100x rent
  coverageRatioPct: number;
  insuranceShortfallStatus: "Critical Unprotected Gap" | "Adequate Standalone Cover" | "Low Value Covered";
  remedyAction: string;
}

/**
 * Calculates RBI Bank Locker 100x Liability Cap and Uncovered Jewelry Risk Gap.
 * Under RBI Revised Locker Guidelines:
 * In case of burglary, dacoity, theft, or fire in the bank premises, the bank's maximum
 * liability is capped at 100 times the prevailing annual rent of the safe deposit locker.
 */
export function calculateBankLockerInsuranceGap(input: BankLockerInput): BankLockerInsuranceReport {
  const rent = Math.max(500, input.annualLockerRentInr);
  const valuables = Math.max(1000, input.estimatedValuablesInsideLockerInr);
  const hasPrivateInsurance = input.hasStandaloneValuableInsurance === true;

  const bankLiabilityCap = rent * 100;
  const uncoveredGap = hasPrivateInsurance ? 0 : Math.max(0, valuables - bankLiabilityCap);
  const coverageRatio = hasPrivateInsurance ? 100 : Number(((bankLiabilityCap / valuables) * 100).toFixed(1));

  let status: BankLockerInsuranceReport["insuranceShortfallStatus"] = "Critical Unprotected Gap";
  if (hasPrivateInsurance) {
    status = "Adequate Standalone Cover";
  } else if (uncoveredGap === 0) {
    status = "Low Value Covered";
  }

  const remedy = hasPrivateInsurance
    ? "Protected: Standalone jewelry insurance covers full appraised valuation."
    : `Warning: If the bank locker is burgled or catches fire, the bank will ONLY compensate up to ₹${bankLiabilityCap.toLocaleString("en-IN")}. You have an uninsured exposure of ₹${uncoveredGap.toLocaleString("en-IN")}! Purchase standalone valuable insurance.`;

  return {
    annualLockerRentInr: rent,
    totalValuablesInsideLockerInr: valuables,
    rbiStatutoryBankLiabilityCapInr: bankLiabilityCap,
    uncoveredRiskGapInr: uncoveredGap,
    coverageRatioPct: coverageRatio,
    insuranceShortfallStatus: status,
    remedyAction: remedy,
  };
}

