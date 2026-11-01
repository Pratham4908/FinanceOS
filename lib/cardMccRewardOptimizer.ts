export interface MccRule {
  mccCode: string;
  categoryName: string;
  defaultRewardRatePct: number; // e.g. 1.5%
  isExcludedFromRewards: boolean;
  surchargeFeePct: number; // e.g. 1% for rent/utility
  surchargeGstPct: number; // 18%
  monthlyRewardCapInr?: number;
  advisoryNote: string;
}

export const COMMON_MCC_DATABASE: Record<string, MccRule> = {
  '6513': {
    mccCode: '6513',
    categoryName: 'Real Estate / Rent Payment',
    defaultRewardRatePct: 0,
    isExcludedFromRewards: true,
    surchargeFeePct: 1.0,
    surchargeGstPct: 18,
    advisoryNote: 'CRITICAL TRAP: 1% + 18% GST surcharge levied by banks, and 0 reward points earned! Use UPI or net banking instead.',
  },
  '6540': {
    mccCode: '6540',
    categoryName: 'Prepaid Wallet / Card Load',
    defaultRewardRatePct: 0,
    isExcludedFromRewards: true,
    surchargeFeePct: 1.0,
    surchargeGstPct: 18,
    advisoryNote: 'Wallet loads are 100% excluded from reward points and carry processing surcharges.',
  },
  '4900': {
    mccCode: '4900',
    categoryName: 'Utilities & Electricity',
    defaultRewardRatePct: 1.0,
    isExcludedFromRewards: false,
    surchargeFeePct: 0,
    surchargeGstPct: 0,
    monthlyRewardCapInr: 1000,
    advisoryNote: 'Utility rewards are capped at ₹1,000/month by most major card issuers. 1% surcharge applies on spends > ₹50k.',
  },
  '5541': {
    mccCode: '5541',
    categoryName: 'Fuel Dispensing Pumps',
    defaultRewardRatePct: 0,
    isExcludedFromRewards: true,
    surchargeFeePct: 1.0, // 1% surcharge waived under ₹4,000
    surchargeGstPct: 18,
    advisoryNote: '1% Fuel surcharge waiver valid for ₹400-₹4,000 transactions. Zero base reward points unless co-branded card.',
  },
  '5411': {
    mccCode: '5411',
    categoryName: 'Groceries & Supermarkets',
    defaultRewardRatePct: 5.0, // Accelerated 5x
    isExcludedFromRewards: false,
    surchargeFeePct: 0,
    surchargeGstPct: 0,
    advisoryNote: 'Prime category! Eligible for 5x to 10x accelerated rewards on shopping & lifestyle credit cards.',
  },
  '5812': {
    mccCode: '5812',
    categoryName: 'Restaurants & Dining',
    defaultRewardRatePct: 4.0, // Accelerated 4x
    isExcludedFromRewards: false,
    surchargeFeePct: 0,
    surchargeGstPct: 0,
    advisoryNote: 'Dining bonus active! Typically earns 2x to 5x reward points or direct 10-15% discount via dining portals.',
  },
};

export interface MccEvaluationInput {
  transactionAmountInr: number;
  merchantCategoryCodeOrName: string; // e.g. "6513" or "rent" or "groceries"
  cardBaseRewardRatePct?: number; // e.g. 1.5%
}

export interface MccEvaluationReport {
  detectedMccCode: string;
  categoryName: string;
  transactionAmountInr: number;
  estimatedRewardValueInr: number;
  estimatedSurchargeFeeInr: number; // fee + 18% GST
  netFinancialGainInr: number; // rewards - surcharges
  isNegativeCarryTrap: boolean; // Surcharge > rewards
  recommendation: string;
}

/**
 * Evaluates Merchant Category Code (MCC) rules to optimize rewards and avoid hidden surcharges.
 */
export function evaluateMccReward(input: MccEvaluationInput): MccEvaluationReport {
  const amt = Math.max(1, input.transactionAmountInr);
  const query = input.merchantCategoryCodeOrName.toLowerCase().trim();

  let matchedRule: MccRule = COMMON_MCC_DATABASE['5411']; // Default retail

  if (query.includes('6513') || query.includes('rent')) {
    matchedRule = COMMON_MCC_DATABASE['6513'];
  } else if (query.includes('6540') || query.includes('wallet') || query.includes('paytm')) {
    matchedRule = COMMON_MCC_DATABASE['6540'];
  } else if (query.includes('4900') || query.includes('util') || query.includes('electric') || query.includes('bill')) {
    matchedRule = COMMON_MCC_DATABASE['4900'];
  } else if (query.includes('5541') || query.includes('5542') || query.includes('fuel') || query.includes('petrol')) {
    matchedRule = COMMON_MCC_DATABASE['5541'];
  } else if (query.includes('5812') || query.includes('dine') || query.includes('restaurant') || query.includes('food')) {
    matchedRule = COMMON_MCC_DATABASE['5812'];
  } else if (query.includes('5411') || query.includes('grocery') || query.includes('supermarket')) {
    matchedRule = COMMON_MCC_DATABASE['5411'];
  }

  const rewardRate = matchedRule.isExcludedFromRewards ? 0 : matchedRule.defaultRewardRatePct;
  const rewardVal = Math.round(amt * (rewardRate / 100));

  const surchargeBase = amt * (matchedRule.surchargeFeePct / 100);
  const surchargeTotal = Math.round(surchargeBase * (1 + matchedRule.surchargeGstPct / 100));

  const netGain = rewardVal - surchargeTotal;
  const isTrap = netGain < 0;

  return {
    detectedMccCode: matchedRule.mccCode,
    categoryName: matchedRule.categoryName,
    transactionAmountInr: amt,
    estimatedRewardValueInr: rewardVal,
    estimatedSurchargeFeeInr: surchargeTotal,
    netFinancialGainInr: netGain,
    isNegativeCarryTrap: isTrap,
    recommendation: isTrap
      ? `DO NOT USE CREDIT CARD: Surcharge of ₹${surchargeTotal.toLocaleString('en-IN')} exceeds rewards (Net loss: -₹${Math.abs(netGain).toLocaleString('en-IN')}). ${matchedRule.advisoryNote}`
      : `OPTIMAL: Earn ₹${rewardVal.toLocaleString('en-IN')} in reward value with zero surcharges. ${matchedRule.advisoryNote}`,
  };
}
