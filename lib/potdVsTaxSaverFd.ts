export interface PotdVsFdInput {
  depositAmountInr: number; // e.g. ₹1,50,000 (80C max)
  potdRatePct?: number; // Post Office 5-Year Time Deposit rate = 7.50% (quarterly compounding, paid annually)
  bankTaxSaverFdRatePct?: number; // e.g. 7.00%
  taxSlabRatePct?: number; // 30% (+ 4% cess)
}

export interface PotdVsFdReport {
  depositAmountInr: number;
  section80cDeductionInr: number;
  potdTotalMaturityInr: number;
  potdTotalInterestInr: number;
  bankFdTotalMaturityInr: number;
  bankFdTotalInterestInr: number;
  postOfficeSovereignLeadInr: number;
  immediateTaxSavedInr: number;
  sovereignSafetyRating: string;
}

export const SECTION_80C_MAX_DEPOSIT = 150000;

/**
 * Compares 5-Year Post Office Time Deposit (POTD) with 5-Year Bank Tax-Saver Fixed Deposit.
 * Both qualify under Section 80C. POTD carries 100% sovereign central government guarantee.
 */
export function comparePotdVsTaxSaverFd(input: PotdVsFdInput): PotdVsFdReport {
  const p = Math.min(SECTION_80C_MAX_DEPOSIT, Math.max(1000, input.depositAmountInr));
  const potdRate = (input.potdRatePct ?? 7.5) / 100;
  const bankRate = (input.bankTaxSaverFdRatePct ?? 7.0) / 100;
  const slabRate = ((input.taxSlabRatePct ?? 30) / 100) * 1.04;

  // POTD: Compounded quarterly: effective annual rate = (1 + r/4)^4 - 1
  const potdEffective = Math.pow(1 + potdRate / 4, 4) - 1;
  const potdMaturity = Math.round(p * Math.pow(1 + potdEffective, 5));
  const potdInterest = potdMaturity - p;

  // Bank Tax Saver: Compounded quarterly
  const bankEffective = Math.pow(1 + bankRate / 4, 4) - 1;
  const bankMaturity = Math.round(p * Math.pow(1 + bankEffective, 5));
  const bankInterest = bankMaturity - p;

  const lead = potdMaturity - bankMaturity;
  const taxSaved = Math.round(p * slabRate);

  return {
    depositAmountInr: p,
    section80cDeductionInr: p,
    potdTotalMaturityInr: potdMaturity,
    potdTotalInterestInr: potdInterest,
    bankFdTotalMaturityInr: bankMaturity,
    bankFdTotalInterestInr: bankInterest,
    postOfficeSovereignLeadInr: lead,
    immediateTaxSavedInr: taxSaved,
    sovereignSafetyRating: "100% Sovereign Guarantee by Ministry of Finance with zero credit risk.",
  };
}

