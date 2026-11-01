export interface SavingsTierSlab {
  minAmount: number;
  maxAmount: number; // Infinity for top tier
  interestRatePct: number;
}

export const HIGH_YIELD_SLABS: SavingsTierSlab[] = [
  { minAmount: 0, maxAmount: 100000, interestRatePct: 3.0 },
  { minAmount: 100000, maxAmount: 500000, interestRatePct: 4.5 },
  { minAmount: 500000, maxAmount: 1000000, interestRatePct: 7.0 },
  { minAmount: 1000000, maxAmount: Infinity, interestRatePct: 7.25 },
];

export const TRADITIONAL_BANK_RATE_PCT = 3.0;

export interface SavingsOptimizationReport {
  balanceInr: number;
  traditionalBankAnnualInterestInr: number;
  highYieldBankAnnualInterestInr: number;
  annualInterestArbitrageGainInr: number;
  effectiveBlendedApyPct: number;
  section80ttaExemptionInr: number; // ₹10,000 max
  taxableInterestInr: number;
  slabBreakdown: {
    tierDescription: string;
    amountInTier: number;
    tierRatePct: number;
    interestEarnedInTier: number;
  }[];
}

/**
 * Calculates High-Yield Savings Bank Account Progressive Tiering vs Traditional 3% Bank Arbitrage.
 */
export function calculateSavingsOptimization(
  balance: number,
  isSeniorCitizen = false
): SavingsOptimizationReport {
  const bal = Math.max(0, balance);
  const traditionalInterest = Math.round(bal * (TRADITIONAL_BANK_RATE_PCT / 100));

  let totalHighYieldInterest = 0;
  const slabBreakdown: SavingsOptimizationReport["slabBreakdown"] = [];

  for (const slab of HIGH_YIELD_SLABS) {
    if (bal > slab.minAmount) {
      const taxableInThisSlab = Math.min(bal, slab.maxAmount) - slab.minAmount;
      const interestInThisSlab = Math.round(taxableInThisSlab * (slab.interestRatePct / 100));
      totalHighYieldInterest += interestInThisSlab;

      slabBreakdown.push({
        tierDescription:
          slab.maxAmount === Infinity
            ? `Above ₹${(slab.minAmount / 100000).toFixed(0)}L`
            : `₹${(slab.minAmount / 100000).toFixed(0)}L to ₹${(slab.maxAmount / 100000).toFixed(0)}L`,
        amountInTier: taxableInThisSlab,
        tierRatePct: slab.interestRatePct,
        interestEarnedInTier: interestInThisSlab,
      });
    }
  }

  const arbitrageGain = Math.max(0, totalHighYieldInterest - traditionalInterest);
  const blendedApy = bal > 0 ? Number(((totalHighYieldInterest / bal) * 100).toFixed(2)) : 0;

  // Sec 80TTA allows up to ₹10,000 deduction on savings interest (or ₹50,000 Sec 80TTB for seniors)
  const exemptionLimit = isSeniorCitizen ? 50000 : 10000;
  const exemptedInterest = Math.min(exemptionLimit, totalHighYieldInterest);
  const taxableInterest = Math.max(0, totalHighYieldInterest - exemptedInterest);

  return {
    balanceInr: bal,
    traditionalBankAnnualInterestInr: traditionalInterest,
    highYieldBankAnnualInterestInr: totalHighYieldInterest,
    annualInterestArbitrageGainInr: arbitrageGain,
    effectiveBlendedApyPct: blendedApy,
    section80ttaExemptionInr: exemptedInterest,
    taxableInterestInr: taxableInterest,
    slabBreakdown,
  };
}

