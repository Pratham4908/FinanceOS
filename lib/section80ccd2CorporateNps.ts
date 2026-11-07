/**
 * Feature 253: Section 80CCD(2) Corporate NPS 14% / 10% Employer Contribution Tax Shield
 * Reference: Section 80CCD(2), Section 17(2)(vii), Finance (No. 2) Act 2024 (14% private sector under New Regime).
 */

export interface CorporateNpsInput {
  annualBasicSalaryPlusDa: number; // e.g. ₹20,00,000
  employerNpsContributionAmount: number;
  employerEpfContributionAmount: number;
  employerSuperannuationContributionAmount: number;
  isGovernmentEmployee: boolean; // Govt employees get 14% in both regimes
  taxRegime: "OLD_TAX_REGIME" | "NEW_TAX_REGIME";
  employeeTaxSlabPercent?: number; // e.g. 30%
}

export interface CorporateNpsResult {
  isEligibleUnderRegime: boolean; // Allowed in BOTH regimes!
  statutoryPercentageLimit: number; // 14% for govt; 14% for private in New Regime (Budget 2024); 10% in Old Regime
  maxDeductibleNpsAmount: number;
  approvedSection80ccd2Deduction: number;
  excessContributionBeyondSalaryCap: number;
  totalCombinedEmployerRetirementContributions: number; // EPF + NPS + Superannuation
  statutoryCombinedSection17_2_viiCap: number; // ₹7,50,000
  taxablePerquisiteUnderSec17_2_vii: number; // Excess above ₹7.5L
  netEffectiveTaxFreeBenefit: number;
  taxSavedEstimate: number;
  complianceGuidance: string;
}

const SECTION_17_2_VII_CAP = 750000; // ₹7.5 Lakhs combined cap

export function calculateCorporateNpsSection80ccd2(
  input: CorporateNpsInput
): CorporateNpsResult {
  const {
    annualBasicSalaryPlusDa,
    employerNpsContributionAmount,
    employerEpfContributionAmount,
    employerSuperannuationContributionAmount,
    isGovernmentEmployee,
    taxRegime,
    employeeTaxSlabPercent = 30,
  } = input;

  // Percentage rule:
  // Govt employees: 14% in both regimes
  // Private employees: 14% under New Regime (Finance Act 2024), 10% under Old Regime
  let pctLimit = 10.0;
  if (isGovernmentEmployee) {
    pctLimit = 14.0;
  } else if (taxRegime === "NEW_TAX_REGIME") {
    pctLimit = 14.0; // Budget 2024 parity!
  } else {
    pctLimit = 10.0;
  }

  const maxSalaryAllowance = Math.round(annualBasicSalaryPlusDa * (pctLimit / 100));
  const approvedNps = Math.min(employerNpsContributionAmount, maxSalaryAllowance);
  const excessSalaryCap = Math.max(0, employerNpsContributionAmount - maxSalaryAllowance);

  // Section 17(2)(vii) Perquisite Check:
  // Combined employer contribution to EPF + NPS + Superannuation > ₹7,50,000 is taxable perquisite!
  const totalCombinedEmployer =
    employerNpsContributionAmount +
    employerEpfContributionAmount +
    employerSuperannuationContributionAmount;

  const excessPerquisite = Math.max(0, totalCombinedEmployer - SECTION_17_2_VII_CAP);

  // Net benefit = Approved deduction - any perquisite tax created
  const taxSaved = Math.round(
    Math.max(0, approvedNps - excessPerquisite) * ((employeeTaxSlabPercent * 1.04) / 100)
  );

  return {
    isEligibleUnderRegime: true, // Available in BOTH regimes!
    statutoryPercentageLimit: pctLimit,
    maxDeductibleNpsAmount: maxSalaryAllowance,
    approvedSection80ccd2Deduction: approvedNps,
    excessContributionBeyondSalaryCap: excessSalaryCap,
    totalCombinedEmployerRetirementContributions: totalCombinedEmployer,
    statutoryCombinedSection17_2_viiCap: SECTION_17_2_VII_CAP,
    taxablePerquisiteUnderSec17_2_vii: excessPerquisite,
    netEffectiveTaxFreeBenefit: Math.max(0, approvedNps - excessPerquisite),
    taxSavedEstimate: taxSaved,
    complianceGuidance: excessPerquisite > 0
      ? `SECTION 17(2)(vii) PERQUISITE WARNING: Aggregate employer retirement contributions (₹${totalCombinedEmployer.toLocaleString()}) exceed ₹7.5 Lakhs ceiling. Excess ₹${excessPerquisite.toLocaleString()} is taxable salary perquisite!`
      : `Corporate NPS Super-Shield: ₹${approvedNps.toLocaleString()} deducted under Section 80CCD(2) (${pctLimit}% of Basic+DA). Valid in BOTH Old and New Regimes without eating into 80C/80CCD(1B) limits!`,
  };
}

