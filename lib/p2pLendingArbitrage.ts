export interface P2pInvestmentInput {
  investedPrincipalInr: number; // max ₹50 Lakhs statutory RBI limit across all platforms
  advertisedGrossInterestRatePct: number; // e.g. 11.5% p.a.
  historicalNpaDefaultRatePct?: number; // e.g. 2.5% default loss
  platformManagementFeePct?: number; // e.g. 1.0% fee
  investorTaxSlabRatePct?: number; // e.g. 30% slab
  tenureYears?: number; // 1 year default
}

export interface P2pArbitrageReport {
  investedPrincipalInr: number;
  grossInterestEarnedInr: number;
  npaDefaultLossInr: number;
  platformFeeInr: number;
  preTaxNetReturnInr: number;
  preTaxNetReturnPct: number;
  taxLiabilityInr: number; // taxed at income tax slab
  postTaxNetInHandInr: number;
  postTaxYieldPct: number;
  rbiCapAdherenceStatus: "Compliant (<= ₹50L)" | "Violation (> ₹50L)";
  riskVerdict: string;
}

export const RBI_P2P_MAX_CAP = 5000000; // ₹50 Lakhs aggregate limit across all NBFC-P2P platforms

/**
 * Calculates Risk-Adjusted Return for Peer-to-Peer (P2P) Lending accounting for default NPAs and taxes.
 */
export function calculateP2pArbitrage(input: P2pInvestmentInput): P2pArbitrageReport {
  const principal = Math.max(1000, input.investedPrincipalInr);
  const grossRate = (input.advertisedGrossInterestRatePct || 11.5) / 100;
  const npaRate = (input.historicalNpaDefaultRatePct ?? 2.5) / 100;
  const feeRate = (input.platformManagementFeePct ?? 1.0) / 100;
  const slabRate = ((input.investorTaxSlabRatePct ?? 30) / 100) * 1.04;
  const tenure = input.tenureYears ?? 1;

  const grossInterest = Math.round(principal * grossRate * tenure);
  const npaLoss = Math.round(principal * npaRate * tenure);
  const platformFee = Math.round(principal * feeRate * tenure);

  const preTaxNet = Math.max(0, grossInterest - npaLoss - platformFee);
  const preTaxYield = Number(((preTaxNet / principal) * 100).toFixed(2));

  // P2P income is treated as "Income from Other Sources" and taxed at normal slab
  const tax = Math.round(preTaxNet * slabRate);
  const postTaxNet = preTaxNet - tax;
  const postTaxYield = Number(((postTaxNet / principal) * 100).toFixed(2));

  const isCompliant = principal <= RBI_P2P_MAX_CAP;

  return {
    investedPrincipalInr: principal,
    grossInterestEarnedInr: grossInterest,
    npaDefaultLossInr: npaLoss,
    platformFeeInr: platformFee,
    preTaxNetReturnInr: preTaxNet,
    preTaxNetReturnPct: preTaxYield,
    taxLiabilityInr: tax,
    postTaxNetInHandInr: postTaxNet,
    postTaxYieldPct: postTaxYield,
    rbiCapAdherenceStatus: isCompliant ? "Compliant (<= ₹50L)" : "Violation (> ₹50L)",
    riskVerdict:
      postTaxYield > 5.5
        ? `Post-tax yield of ${postTaxYield}% beats savings accounts, but carries unsecured credit default risk.`
        : "High default loss and slab taxation erode net return below debt mutual funds.",
  };
}

