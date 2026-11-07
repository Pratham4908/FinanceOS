/**
 * Feature 286: Section 80C vs 80CCD(1B) Tier 1 NPS Allocation Optimizer
 * 
 * Indian Income Tax Act Rules:
 * - Section 80C ceiling: ₹1,50,000 (covers EPF, PPF, ELSS, Life Insurance, Home Loan Principal, Tuition fees, SSY, etc.)
 * - Section 80CCD(1B): Exclusive dedicated deduction up to ₹50,000 for employee/individual contribution to NPS Tier 1.
 * - Maximum combined shelter under Old Tax Regime: ₹2,00,000.
 * - Optimization Rule: NPS Tier 1 contribution can be claimed either under 80CCD(1) [which shares the 80C ₹1.5L cap]
 *   or under 80CCD(1B) [exclusive ₹50k cap].
 *   If a taxpayer contributes ₹50k to NPS and has ₹1.5L in other 80C items, allocating NPS to 80CCD(1B) prevents
 *   wasting ₹50,000 of other 80C investments, maximizing tax deductions to ₹2,00,000.
 */

export interface NpsAllocationInput {
  npsTier1Contribution: number;
  other80cInvestments: number; // EPF, PPF, ELSS, Insurance, Home loan principal, etc.
  marginalTaxBracketPercent: number; // e.g. 5, 20, 30
  cessPercent?: number; // default 4%
}

export interface NpsAllocationResult {
  unoptimized: {
    claimed80C: number;
    claimed80CCD1B: number;
    totalDeduction: number;
    wasted80CInvestments: number;
    taxSaved: number;
  };
  optimized: {
    claimed80C: number;
    claimed80CCD1B: number;
    totalDeduction: number;
    remaining80CRoom: number;
    remaining80CCD1BRoom: number;
    wasted80CInvestments: number;
    taxSaved: number;
  };
  additionalDeductionUnlocked: number;
  additionalTaxSaved: number;
  effectiveTaxRateWithCess: number;
  recommendations: string[];
}

export const SEC_80C_STATUTORY_CAP = 150000;
export const SEC_80CCD1B_STATUTORY_CAP = 50000;
export const MAX_COMBINED_SHELTER = SEC_80C_STATUTORY_CAP + SEC_80CCD1B_STATUTORY_CAP; // ₹2,00,000

export function calculateNps80ccd1bAllocation(input: NpsAllocationInput): NpsAllocationResult {
  const nps = Math.max(0, input.npsTier1Contribution);
  const other80c = Math.max(0, input.other80cInvestments);
  const slab = Math.max(0, input.marginalTaxBracketPercent);
  const cess = input.cessPercent !== undefined ? input.cessPercent : 4;
  const effectiveTaxRate = slab * (1 + cess / 100);

  // UNOPTIMIZED SCENARIO (Common error: dumps NPS into 80C first)
  const unopt80CUsedByNps = Math.min(nps, SEC_80C_STATUTORY_CAP);
  const unopt80CRoomLeftForOther = SEC_80C_STATUTORY_CAP - unopt80CUsedByNps;
  const unoptOtherClaimed = Math.min(other80c, unopt80CRoomLeftForOther);
  const unoptTotal80C = unopt80CUsedByNps + unoptOtherClaimed;

  const unoptNpsSpilloverTo80CCD1B = Math.min(
    Math.max(0, nps - unopt80CUsedByNps),
    SEC_80CCD1B_STATUTORY_CAP
  );
  const unoptTotalDeduction = unoptTotal80C + unoptNpsSpilloverTo80CCD1B;
  const unoptWasted80C = Math.max(0, other80c - unoptOtherClaimed);
  const unoptTaxSaved = Math.round((unoptTotalDeduction * effectiveTaxRate) / 100);

  // OPTIMIZED SCENARIO (Allocates NPS to 80CCD(1B) FIRST up to ₹50k, then uses other 80C to fill ₹1.5L cap)
  const optClaimed80CCD1B = Math.min(nps, SEC_80CCD1B_STATUTORY_CAP);
  const optNpsRemainingFor80C = Math.max(0, nps - optClaimed80CCD1B);

  // Other 80C takes precedence in 80C
  const optOtherClaimed = Math.min(other80c, SEC_80C_STATUTORY_CAP);
  const opt80CRoomLeft = SEC_80C_STATUTORY_CAP - optOtherClaimed;
  const optNpsClaimedIn80C = Math.min(optNpsRemainingFor80C, opt80CRoomLeft);
  const optTotal80C = optOtherClaimed + optNpsClaimedIn80C;

  const optTotalDeduction = optTotal80C + optClaimed80CCD1B;
  const optWasted80C = Math.max(0, other80c + optNpsRemainingFor80C - SEC_80C_STATUTORY_CAP);
  const optTaxSaved = Math.round((optTotalDeduction * effectiveTaxRate) / 100);

  const additionalDeduction = Math.max(0, optTotalDeduction - unoptTotalDeduction);
  const additionalTaxSaved = Math.max(0, optTaxSaved - unoptTaxSaved);

  const recommendations: string[] = [];
  if (optClaimed80CCD1B === SEC_80CCD1B_STATUTORY_CAP) {
    recommendations.push(
      "Maximum ₹50,000 allocated to Section 80CCD(1B). This is 100% exclusive over and above Section 80C."
    );
  } else if (nps < SEC_80CCD1B_STATUTORY_CAP) {
    const gap = SEC_80CCD1B_STATUTORY_CAP - nps;
    recommendations.push(
      `You can deposit an additional ₹${gap.toLocaleString("en-IN")} into NPS Tier 1 to claim the full ₹50,000 deduction under 80CCD(1B).`
    );
  }

  if (optTotal80C < SEC_80C_STATUTORY_CAP) {
    const gap80C = SEC_80C_STATUTORY_CAP - optTotal80C;
    recommendations.push(
      `Section 80C has ₹${gap80C.toLocaleString("en-IN")} unused room. You can invest in PPF, ELSS, or EPF.`
    );
  } else {
    recommendations.push("Section 80C is fully utilized at the statutory ceiling of ₹1,50,000.");
  }

  if (additionalTaxSaved > 0) {
    recommendations.push(
      `Smart reallocation unblocks ₹${additionalDeduction.toLocaleString("en-IN")} extra deduction, saving ₹${additionalTaxSaved.toLocaleString("en-IN")} in taxes at ${effectiveTaxRate.toFixed(1)}% effective rate.`
    );
  }

  return {
    unoptimized: {
      claimed80C: unoptTotal80C,
      claimed80CCD1B: unoptNpsSpilloverTo80CCD1B,
      totalDeduction: unoptTotalDeduction,
      wasted80CInvestments: unoptWasted80C,
      taxSaved: unoptTaxSaved,
    },
    optimized: {
      claimed80C: optTotal80C,
      claimed80CCD1B: optClaimed80CCD1B,
      totalDeduction: optTotalDeduction,
      remaining80CRoom: Math.max(0, SEC_80C_STATUTORY_CAP - optTotal80C),
      remaining80CCD1BRoom: Math.max(0, SEC_80CCD1B_STATUTORY_CAP - optClaimed80CCD1B),
      wasted80CInvestments: optWasted80C,
      taxSaved: optTaxSaved,
    },
    additionalDeductionUnlocked: additionalDeduction,
    additionalTaxSaved: additionalTaxSaved,
    effectiveTaxRateWithCess: effectiveTaxRate,
    recommendations,
  };
}

