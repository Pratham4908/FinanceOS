/**
 * Feature 283: Sukanya Samriddhi Yojana (SSY) 15-Year Deposit vs 21-Year Maturity Compounding Engine
 * Reference: Sukanya Samriddhi Account Rules 2019, Rule 5(1), Rule 7(3), Rule 13; Section 10(11A).
 */

export interface SsyCompoundingInput {
  annualDepositAmount: number; // e.g. ₹1,50,000 (Statutory cap ₹1.5L/year)
  interestRatePercent?: number; // 8.2% p.a.
}

export interface YearProjection {
  yearNumber: number;
  phase: 'DEPOSIT_PHASE_YR_1_TO_15' | 'GROWTH_ONLY_PHASE_YR_16_TO_21';
  depositMadeInYear: number;
  interestEarnedInYear: number;
  closingBalance: number;
}

export interface SsyCompoundingResult {
  statutoryDepositPeriodYears: number; // 15 years
  statutoryMaturityPeriodYears: number; // 21 years
  totalPrincipalDepositedOver15Years: number; // ₹22,50,000 for ₹1.5L/yr
  corpusAtEndOfYear15: number;
  totalInterestEarnedDuringDepositPhase: number;
  corpusAtMaturityYear21: number;
  growthOnlyPhaseInterestGain: number; // Compounding purely in years 16-21 without deposits
  totalMaturityInterestEarned: number;
  taxExemptionStatus: string;
  yearlyProjections: YearProjection[];
  complianceGuidance: string;
}

const SSY_RATE = 8.2; // 8.2% p.a. compounded annually

export function calculateSsy15Vs21Maturity(
  input: SsyCompoundingInput
): SsyCompoundingResult {
  const { annualDepositAmount, interestRatePercent = SSY_RATE } = input;

  const rate = interestRatePercent / 100;
  const projections: YearProjection[] = [];

  let balance = 0;
  let totalDeposited = 0;
  let corpusAtYear15 = 0;

  for (let yr = 1; yr <= 21; yr++) {
    const isDepositPhase = yr <= 15;
    const deposit = isDepositPhase ? annualDepositAmount : 0;
    totalDeposited += deposit;

    const openingWithDeposit = balance + deposit;
    const interest = Math.round(openingWithDeposit * rate);
    balance = openingWithDeposit + interest;

    if (yr === 15) {
      corpusAtYear15 = balance;
    }

    projections.push({
      yearNumber: yr,
      phase: isDepositPhase
        ? 'DEPOSIT_PHASE_YR_1_TO_15'
        : 'GROWTH_ONLY_PHASE_YR_16_TO_21',
      depositMadeInYear: deposit,
      interestEarnedInYear: interest,
      closingBalance: balance,
    });
  }

  const maturityCorpus = balance;
  const growthOnlyInterest = maturityCorpus - corpusAtYear15;
  const depositPhaseInterest = corpusAtYear15 - totalDeposited;
  const totalInterest = maturityCorpus - totalDeposited;

  return {
    statutoryDepositPeriodYears: 15,
    statutoryMaturityPeriodYears: 21,
    totalPrincipalDepositedOver15Years: totalDeposited,
    corpusAtEndOfYear15: corpusAtYear15,
    totalInterestEarnedDuringDepositPhase: depositPhaseInterest,
    corpusAtMaturityYear21: maturityCorpus,
    growthOnlyPhaseInterestGain: growthOnlyInterest,
    totalMaturityInterestEarned: totalInterest,
    taxExemptionStatus: '100% Tax-Free under Section 10(11A) (EEE Category)',
    yearlyProjections: projections,
    complianceGuidance: `SSY Power of Compounding: Total investment of ₹${totalDeposited.toLocaleString()} grows to ₹${corpusAtYear15.toLocaleString()} at Year 15. In Years 16-21, with ZERO deposits, the corpus compounds by an additional ₹${growthOnlyInterest.toLocaleString()} to reach ₹${maturityCorpus.toLocaleString()} at Year 21 maturity. Entire maturity amount is 100% tax-free.`,
  };
}

