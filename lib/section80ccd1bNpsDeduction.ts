/**
 * Feature 243: Section 80CCD(1B) Additional ₹50,000 NPS Tier-1 Deduction Stack
 * Reference: Section 80CCD(1B), Section 80CCD(1) & Section 80CCE of Income Tax Act 1961.
 */

export interface Section80ccd1bInput {
  npsTier1ContributionInFy: number;
  otherSection80cInvestments: number; // EPF, PPF, ELSS, Insurance
  npsTier1AmountClaimedUnder80ccd1: number; // Part claimed under 80C
  taxRegime: "OLD_TAX_REGIME" | "NEW_TAX_REGIME";
  taxpayerSlabRatePercent?: number; // e.g. 30%
}

export interface Section80ccd1bResult {
  isEligibleUnderRegime: boolean;
  statutoryMax80cLimit: number; // ₹1,50,000
  statutoryMax80ccd1bLimit: number; // ₹50,000
  combinedTotalMaxPossible: number; // ₹2,00,000
  approved80cClaim: number;
  approved80ccd1bClaim: number;
  totalCombinedDeductionClaimed: number;
  unutilizedNpsContribution: number;
  taxSavedEstimateAtSlab: number;
  stackingOptimizationAdvisory: string;
}

const SECTION_80C_MAX_CAP = 150000;
const SECTION_80CCD1B_MAX_CAP = 50000;

export function calculateSection80ccd1bStack(input: Section80ccd1bInput): Section80ccd1bResult {
  const {
    npsTier1ContributionInFy,
    otherSection80cInvestments,
    taxRegime,
    taxpayerSlabRatePercent = 30,
  } = input;

  if (taxRegime === "NEW_TAX_REGIME") {
    return {
      isEligibleUnderRegime: false,
      statutoryMax80cLimit: SECTION_80C_MAX_CAP,
      statutoryMax80ccd1bLimit: SECTION_80CCD1B_MAX_CAP,
      combinedTotalMaxPossible: SECTION_80C_MAX_CAP + SECTION_80CCD1B_MAX_CAP,
      approved80cClaim: 0,
      approved80ccd1bClaim: 0,
      totalCombinedDeductionClaimed: 0,
      unutilizedNpsContribution: npsTier1ContributionInFy,
      taxSavedEstimateAtSlab: 0,
      stackingOptimizationAdvisory:
        "New Tax Regime (Section 115BAC) active: Employee NPS under 80CCD(1B) is unavailable. Only employer NPS under 80CCD(2) is deductible.",
    };
  }

  // Optimal stacking algorithm:
  // Step 1: Maximize ₹50,000 under Section 80CCD(1B) first using NPS contribution!
  const claimed80ccd1b = Math.min(npsTier1ContributionInFy, SECTION_80CCD1B_MAX_CAP);
  const remainingNpsFor80c = Math.max(0, npsTier1ContributionInFy - claimed80ccd1b);

  // Step 2: Pool remaining NPS + other 80C into Section 80C up to ₹1,50,000
  const total80cCandidate = otherSection80cInvestments + remainingNpsFor80c;
  const claimed80c = Math.min(total80cCandidate, SECTION_80C_MAX_CAP);

  const totalDeduction = claimed80c + claimed80ccd1b;
  const totalInvested = otherSection80cInvestments + npsTier1ContributionInFy;
  const unutilized = Math.max(0, totalInvested - totalDeduction);

  const taxSaved = Math.round(totalDeduction * ((taxpayerSlabRatePercent * 1.04) / 100));

  return {
    isEligibleUnderRegime: true,
    statutoryMax80cLimit: SECTION_80C_MAX_CAP,
    statutoryMax80ccd1bLimit: SECTION_80CCD1B_MAX_CAP,
    combinedTotalMaxPossible: 200000,
    approved80cClaim: claimed80c,
    approved80ccd1bClaim: claimed80ccd1b,
    totalCombinedDeductionClaimed: totalDeduction,
    unutilizedNpsContribution: unutilized,
    taxSavedEstimateAtSlab: taxSaved,
    stackingOptimizationAdvisory: `Optimal Stacking Engine: ₹${claimed80ccd1b.toLocaleString()} routed to exclusive Section 80CCD(1B) bucket + ₹${claimed80c.toLocaleString()} routed to Section 80C bucket. Total ₹${totalDeduction.toLocaleString()} tax shielded out of ₹2,00,000 maximum ceiling (Tax Saved: ₹${taxSaved.toLocaleString()} at ${taxpayerSlabRatePercent}% slab).`,
  };
}

