export interface HealthCoverConfig {
  baseCoverInr: number; // e.g. 5,00,000
  targetTotalCoverInr: number; // e.g. 1,00,00,000 (1 Crore)
  deductibleInr: number; // usually equal to base cover
  isSelfSeniorCitizen: boolean;
  areParentsCovered: boolean;
  areParentsSeniorCitizens: boolean;
  preventiveCheckupClaimed: boolean; // up to ₹5,000 under 80D
}

export interface HealthCoverComparison {
  targetCoverInr: number;
  baseOnlyOption: {
    baseCoverInr: number;
    annualPremiumInr: number;
    description: string;
  };
  optimizedSuperTopUpOption: {
    baseCoverInr: number;
    superTopUpCoverInr: number;
    deductibleInr: number;
    basePremiumInr: number;
    topUpPremiumInr: number;
    totalAnnualPremiumInr: number;
  };
  annualSavingsInr: number;
  savingsPercentage: number;
  tenYearCumulativeSavingsCompounded: number; // compounded at 8%
  section80D: {
    selfFamilyDeductionLimit: number; // ₹25,000 or ₹50,000
    parentsDeductionLimit: number; // ₹25,000 or ₹50,000
    preventiveHealthCheckupLimit: number; // ₹5,000
    total80dLimit: number;
    taxShieldAmount30Pct: number; // 30% slab + 4% cess = 31.2%
    effectiveNetPremiumPostTax: number;
  };
}

/**
 * Calculates Health Insurance Super Top-Up Arbitrage & Section 80D Tax Optimization.
 */
export function calculateSuperTopUpOptimization(config: HealthCoverConfig): HealthCoverComparison {
  const targetCover = Math.max(1000000, config.targetTotalCoverInr);
  const baseCover = Math.min(targetCover, Math.max(300000, config.baseCoverInr));
  const deductible = config.deductibleInr > 0 ? config.deductibleInr : baseCover;
  const superTopUpCover = Math.max(0, targetCover - deductible);

  // Actuarial premium heuristics (Indian retail health market standards)
  // High base policy: scales steeply because insurer carries 1st rupee risk
  // Base ~₹10L = ₹18,000; ~₹25L = ₹32,000; ~₹50L = ₹48,000; ~₹1Cr = ₹72,000
  const highBaseAnnualPremium = Math.round(
    14000 + (targetCover / 100000) * 580
  );

  // Optimized strategy:
  // Base ₹5L premium is ~₹12,000
  // Super Top-Up of ₹95L with ₹5L deductible is only ~₹4,500 - ₹6,000 because catastrophic risk frequency is low
  const baseOnlyPremium = Math.round(7000 + (baseCover / 100000) * 1000);
  const topUpPremium = Math.round(2500 + (superTopUpCover / 100000) * 35);
  const optimizedTotalPremium = baseOnlyPremium + topUpPremium;

  const annualSavings = Math.max(0, highBaseAnnualPremium - optimizedTotalPremium);
  const savingsPct = Number(((annualSavings / highBaseAnnualPremium) * 100).toFixed(0));

  // 10-Year cumulative savings compounded at 8% p.a.
  // FV of annuity = P * [((1 + r)^n - 1) / r]
  const rate = 0.08;
  const tenYears = 10;
  const compoundFactor = (Math.pow(1 + rate, tenYears) - 1) / rate;
  const tenYearCumulativeSavings = Math.round(annualSavings * compoundFactor);

  // Section 80D Limits
  const selfLimit = config.isSelfSeniorCitizen ? 50000 : 25000;
  const parentsLimit = config.areParentsCovered
    ? config.areParentsSeniorCitizens
      ? 50000
      : 25000
    : 0;
  const total80dLimit = selfLimit + parentsLimit;

  // Preventive checkup is within the overall limit
  const eligiblePremiumForDeduction = Math.min(total80dLimit, optimizedTotalPremium);
  const taxShield = Math.round(eligiblePremiumForDeduction * 0.312); // 30% tax bracket
  const effectiveNetPremium = Math.max(0, optimizedTotalPremium - taxShield);

  return {
    targetCoverInr: targetCover,
    baseOnlyOption: {
      baseCoverInr: targetCover,
      annualPremiumInr: highBaseAnnualPremium,
      description: `Single standalone ₹${(targetCover / 100000).toFixed(0)} Lakh base policy`,
    },
    optimizedSuperTopUpOption: {
      baseCoverInr: baseCover,
      superTopUpCoverInr: superTopUpCover,
      deductibleInr: deductible,
      basePremiumInr: baseOnlyPremium,
      topUpPremiumInr: topUpPremium,
      totalAnnualPremiumInr: optimizedTotalPremium,
    },
    annualSavingsInr: annualSavings,
    savingsPercentage: savingsPct,
    tenYearCumulativeSavingsCompounded: tenYearCumulativeSavings,
    section80D: {
      selfFamilyDeductionLimit: selfLimit,
      parentsDeductionLimit: parentsLimit,
      preventiveHealthCheckupLimit: 5000,
      total80dLimit,
      taxShieldAmount30Pct: taxShield,
      effectiveNetPremiumPostTax: effectiveNetPremium,
    },
  };
}

