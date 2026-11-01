export interface PpfExtensionInput {
  maturedCorpusInr: number; // Balance at end of 15 years, e.g. ₹40,00,000
  extensionMode: 'WITH_CONTRIBUTION' | 'WITHOUT_CONTRIBUTION';
  annualFreshContributionInr?: number; // e.g. ₹1,50,000 if with contribution
  extensionBlockCount?: 1 | 2 | 3; // 5, 10, or 15 years further extension
  ppfInterestRatePct?: number; // 7.10% standard rate
  taxSlabRatePct?: number; // e.g. 30% for 80C calculation
}

export interface PpfExtensionReport {
  extensionMode: 'WITH_CONTRIBUTION' | 'WITHOUT_CONTRIBUTION';
  extensionYears: number; // 5 * blockCount
  initialMaturedCorpusInr: number;
  totalFreshDepositedInr: number;
  projectedExtendedCorpusInr: number;
  totalTaxFreeInterestEarnedInr: number;
  maximumPermissibleWithdrawalInr: number; // 60% for with-contribution, or 100% for without-contribution
  formHSubmissionMandatory: boolean; // Must submit within 1 year for fresh contribution
  cumulative80cTaxSavedInr: number;
  advisoryRule: string;
}

export const PPF_DEFAULT_RATE_PCT = 7.10;
export const PPF_BLOCK_YEARS = 5;

/**
 * Calculates Public Provident Fund (PPF) 5-year block extension compounding,
 * Form H compliance rules, and partial liquidity constraints.
 */
export function calculatePpfExtension(input: PpfExtensionInput): PpfExtensionReport {
  const p = Math.max(50000, input.maturedCorpusInr);
  const blocks = input.extensionBlockCount ?? 1;
  const totalYears = blocks * PPF_BLOCK_YEARS;
  const r = (input.ppfInterestRatePct ?? PPF_DEFAULT_RATE_PCT) / 100;
  const isWithContribution = input.extensionMode === 'WITH_CONTRIBUTION';
  const annualDeposit = isWithContribution ? Math.min(150000, Math.max(500, input.annualFreshContributionInr ?? 150000)) : 0;
  const slabRate = ((input.taxSlabRatePct ?? 30) / 100) * 1.04;

  let currentBalance = p;
  let totalDeposited = 0;

  for (let year = 1; year <= totalYears; year++) {
    // Interest is calculated on lowest balance between 5th and end of month
    // Compounded annually at year end
    currentBalance = (currentBalance + annualDeposit) * (1 + r);
    totalDeposited += annualDeposit;
  }

  const projectedCorpus = Math.round(currentBalance);
  const totalInterestEarned = projectedCorpus - (p + totalDeposited);
  const cumulativeTaxSaved = Math.round(totalDeposited * slabRate);

  // Partial withdrawal limits:
  // With contribution: Max 60% of balance at beginning of block
  // Without contribution: Can withdraw any amount once per financial year
  const maxWithdrawal = isWithContribution ? Math.round(p * 0.60) : p;

  return {
    extensionMode: input.extensionMode,
    extensionYears: totalYears,
    initialMaturedCorpusInr: p,
    totalFreshDepositedInr: totalDeposited,
    projectedExtendedCorpusInr: projectedCorpus,
    totalTaxFreeInterestEarnedInr: totalInterestEarned,
    maximumPermissibleWithdrawalInr: maxWithdrawal,
    formHSubmissionMandatory: isWithContribution,
    cumulative80cTaxSavedInr: cumulativeTaxSaved,
    advisoryRule: isWithContribution
      ? `Form H must be submitted to bank/post office within 1 year of maturity. 60% withdrawal cap (₹${maxWithdrawal.toLocaleString('en-IN')}) applies over the 5-year block.`
      : `No Form H needed. Balance earns 100% tax-free 7.1% interest with unlimited annual withdrawal flexibility.`,
  };
}

