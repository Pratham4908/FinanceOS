/**
 * Feature 281: Section 194N 2% / 5% Cash Withdrawal TDS for Non-ITR Filers Sentinel
 * Reference: Section 194N of Income Tax Act 1961, First Proviso (Finance Act 2020 amendment).
 */

export interface Section194nCashInput {
  currentCashWithdrawalAmount: number; // e.g. ₹30,00,000
  aggregateCashWithdrawnInFySoFar: number; // e.g. ₹15,00,000
  hasFiledItrForPreceding3Years: boolean; // First proviso trigger
  isExemptEntityGovtOrBank: boolean; // CBDT exemptions
}

export interface Section194nCashResult {
  isTdsApplicable: boolean;
  applicableThreshold: number; // ₹20 Lakhs (non-filers) vs ₹1 Crore (compliant filers)
  cumulativeWithdrawalInFy: number;
  tdsTier2PercentAmount: number; // 2% bracket
  tdsTier5PercentAmount: number; // 5% bracket
  totalTdsAmountToDeduct: number;
  netCashDisbursedToCustomer: number;
  punitiveNonFilerStatusApplied: boolean;
  complianceGuidance: string;
}

const REGULAR_FILER_THRESHOLD = 10000000; // ₹1 Crore
const NON_FILER_TIER1_THRESHOLD = 2000000; // ₹20 Lakhs
const NON_FILER_TIER2_THRESHOLD = 10000000; // ₹1 Crore

export function calculateSection194nCashTds(input: Section194nCashInput): Section194nCashResult {
  const {
    currentCashWithdrawalAmount,
    aggregateCashWithdrawnInFySoFar,
    hasFiledItrForPreceding3Years,
    isExemptEntityGovtOrBank,
  } = input;

  const totalWithdrawn = aggregateCashWithdrawnInFySoFar + currentCashWithdrawalAmount;

  if (isExemptEntityGovtOrBank) {
    return {
      isTdsApplicable: false,
      applicableThreshold: REGULAR_FILER_THRESHOLD,
      cumulativeWithdrawalInFy: totalWithdrawn,
      tdsTier2PercentAmount: 0,
      tdsTier5PercentAmount: 0,
      totalTdsAmountToDeduct: 0,
      netCashDisbursedToCustomer: currentCashWithdrawalAmount,
      punitiveNonFilerStatusApplied: false,
      complianceGuidance:
        'Customer is an exempt entity (Government, Banking institution, White-Label ATM operator). Zero TDS under Section 194N third proviso.',
    };
  }

  let totalTds = 0;
  let tier2Amount = 0;
  let tier5Amount = 0;

  if (hasFiledItrForPreceding3Years) {
    // Compliant Filer: 2% on withdrawals above ₹1 Crore
    const threshold = REGULAR_FILER_THRESHOLD;
    if (totalWithdrawn > threshold) {
      // Taxable portion in this withdrawal
      const previouslyTaxed = Math.max(0, aggregateCashWithdrawnInFySoFar - threshold);
      const totalTaxable = totalWithdrawn - threshold;
      const currentTaxable = Math.max(0, totalTaxable - previouslyTaxed);
      totalTds = Math.round(currentTaxable * 0.02);
      tier2Amount = totalTds;
    }

    return {
      isTdsApplicable: totalTds > 0,
      applicableThreshold: threshold,
      cumulativeWithdrawalInFy: totalWithdrawn,
      tdsTier2PercentAmount: tier2Amount,
      tdsTier5PercentAmount: 0,
      totalTdsAmountToDeduct: totalTds,
      netCashDisbursedToCustomer: currentCashWithdrawalAmount - totalTds,
      punitiveNonFilerStatusApplied: false,
      complianceGuidance:
        totalTds > 0
          ? `Section 194N Compliant Filer: Cumulative cash withdrawals of ₹${totalWithdrawn.toLocaleString()} exceed ₹1 Crore. 2% TDS (₹${totalTds.toLocaleString()}) deducted on excess cash.`
          : `Section 194N Compliant Filer: Cumulative cash withdrawals of ₹${totalWithdrawn.toLocaleString()} are within the statutory ₹1 Crore limit. Zero TDS.`,
    };
  }

  // Non-Filer Punitive Regime under First Proviso:
  // Tier 1: ₹20L to ₹1Cr -> 2%
  // Tier 2: Above ₹1Cr -> 5%
  const previouslyTaxedTier1 = Math.max(
    0,
    Math.min(aggregateCashWithdrawnInFySoFar, NON_FILER_TIER2_THRESHOLD) - NON_FILER_TIER1_THRESHOLD
  );
  const totalTaxableTier1 = Math.max(
    0,
    Math.min(totalWithdrawn, NON_FILER_TIER2_THRESHOLD) - NON_FILER_TIER1_THRESHOLD
  );
  const currentTaxableTier1 = Math.max(0, totalTaxableTier1 - previouslyTaxedTier1);
  tier2Amount = Math.round(currentTaxableTier1 * 0.02);

  const previouslyTaxedTier2 = Math.max(0, aggregateCashWithdrawnInFySoFar - NON_FILER_TIER2_THRESHOLD);
  const totalTaxableTier2 = Math.max(0, totalWithdrawn - NON_FILER_TIER2_THRESHOLD);
  const currentTaxableTier2 = Math.max(0, totalTaxableTier2 - previouslyTaxedTier2);
  tier5Amount = Math.round(currentTaxableTier2 * 0.05);

  totalTds = tier2Amount + tier5Amount;

  return {
    isTdsApplicable: totalTds > 0,
    applicableThreshold: NON_FILER_TIER1_THRESHOLD,
    cumulativeWithdrawalInFy: totalWithdrawn,
    tdsTier2PercentAmount: tier2Amount,
    tdsTier5PercentAmount: tier5Amount,
    totalTdsAmountToDeduct: totalTds,
    netCashDisbursedToCustomer: currentCashWithdrawalAmount - totalTds,
    punitiveNonFilerStatusApplied: true,
    complianceGuidance:
      totalTds > 0
        ? `Section 194N Non-Filer Punitive Alert: Customer failed to file ITRs for preceding 3 years. Threshold slashed to ₹20 Lakhs. Deducting ₹${totalTds.toLocaleString()} (2% on ₹20L-₹1Cr: ₹${tier2Amount.toLocaleString()}; 5% on >₹1Cr: ₹${tier5Amount.toLocaleString()}).`
        : `Non-Filer Safe Harbor: Cumulative cash withdrawals of ₹${totalWithdrawn.toLocaleString()} are within the ₹20 Lakhs non-filer threshold.`,
  };
}

