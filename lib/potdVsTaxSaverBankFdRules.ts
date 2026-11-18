/**
 * Feature 360: Post Office 5-Year Time Deposit (POTD) vs 5-Year Tax Saver Bank FD Dual Matrix
 *
 * Statutory References:
 * - Section 80C(2)(xxi) of the Income-tax Act, 1961 (5-Year Term Deposit with Post Office).
 * - Bank Fixed Deposit Scheme, 2006 (Notification S.O. 1220(E)).
 * - Post Office Time Deposit Rules, 2019.
 * - Section 80TTB (₹50,000 interest deduction for Senior Citizens).
 * - Section 194A (Bank FD TDS vs Post Office TDS exemptions).
 *
 * Key Statutory Rules:
 * 1. Strict 5-Year Statutory Lock-In:
 *    - Premature encashment or pledge of 5-year tax-saver deposits is legally prohibited under Section 80C.
 * 2. Sovereign Guarantee vs DICGC Insurance Cap:
 *    - 5-Year POTD: 100% sovereign-guaranteed by Government of India with zero default risk on unlimited principal.
 *    - Bank Tax Saver FD: Protected by DICGC only up to ₹5,00,000 per depositor per bank.
 * 3. Rate Comparison:
 *    - 5-Year POTD: 7.5% p.a. (quarterly compounded, paid annually).
 *    - Bank Tax Saver FD: Typically 6.5% to 7.0% p.a. (cumulative quarterly compounding).
 * 4. TDS Mechanics:
 *    - Bank FDs deduct 10% TDS under Section 194A if annual interest exceeds ₹40,000 (₹50,000 for senior citizens).
 *    - Post Office Time Deposits do not deduct TDS at the post office counter (assessees report in ITR).
 */

export interface PotdVsBankFdInput {
  depositPrincipal: number; // e.g. ₹1,50,000 (80C max)
  potdAnnualRatePercent?: number; // Default 7.5%
  bankFdAnnualRatePercent?: number; // Default 6.8%
  taxpayerAge: number;
  taxpayerMarginalTaxRatePercent: number; // e.g. 30%
}

export interface PotdVsBankFdResult {
  depositPrincipalConsidered: number;
  eligible80cDeduction: number; // Capped at ₹1.5L
  taxSavedUnder80C: number;
  potdAnnualInterestPayout: number;
  potdTotal5YearInterest: number;
  potdTotalMaturityCorpus: number;
  bankFdTotal5YearInterest: number;
  bankFdTotalMaturityCorpus: number;
  potdTotalGainAdvantageOverBankFd: number;
  isSeniorCitizenEligibleFor80Ttb: boolean;
  section80TtbDeductionAllowed: number;
  potdIs100PercentSovereignBacked: boolean;
  bankFdDicgcRiskExposureAbove5Lakhs: number;
  notes: string[];
}

export const POTD_DEFAULT_5YR_RATE = 0.075; // 7.5%
export const BANK_FD_DEFAULT_RATE = 0.068; // 6.8%
export const SECTION_80C_MAX = 150000;

export function calculatePotdVsBankFdComparison(input: PotdVsBankFdInput): PotdVsBankFdResult {
  const notes: string[] = [];
  const principal = Math.max(0, input.depositPrincipal);
  const potdRate = input.potdAnnualRatePercent ? input.potdAnnualRatePercent / 100 : POTD_DEFAULT_5YR_RATE;
  const bankRate = input.bankFdAnnualRatePercent ? input.bankFdAnnualRatePercent / 100 : BANK_FD_DEFAULT_RATE;
  const taxRate = (input.taxpayerMarginalTaxRatePercent || 30) / 100;
  const isSenior = input.taxpayerAge >= 60;

  const deduction80c = Math.min(principal, SECTION_80C_MAX);
  const taxSaved80c = deduction80c * taxRate;

  // POTD: 7.5% quarterly compounding over 5 years (20 quarters):
  // Annual payout = P * [ (1 + r/4)^4 - 1 ]
  const potdAnnualInterest = principal * (Math.pow(1 + potdRate / 4, 4) - 1);
  const potdTotalMaturityCorpus = principal * Math.pow(1 + potdRate / 4, 20);
  const potdTotal5YrInterest = potdTotalMaturityCorpus - principal;

  // Bank FD: 6.8% quarterly compounding over 5 years (20 quarters):
  const bankFdTotalCorpus = principal * Math.pow(1 + bankRate / 4, 20);
  const bankFdTotal5YrInterest = bankFdTotalCorpus - principal;

  const potdGainAdvantage = potdTotalMaturityCorpus - bankFdTotalCorpus;

  // Senior citizen 80TTB deduction evaluation
  const allowed80Ttb = isSenior ? Math.min(50000, potdAnnualInterest) : 0;

  // DICGC risk exposure (amount above ₹5 Lakhs in single bank)
  const dicgcExposure = Math.max(0, bankFdTotalCorpus - 500000);

  notes.push(
    `5-Year POTD Sovereign Advantage: Yields ${(potdRate * 100).toFixed(1)}% sovereign guaranteed return, beating Bank FD (${(bankRate * 100).toFixed(1)}%) by ₹${Math.round(potdGainAdvantage).toLocaleString('en-IN')}.`,
  );
  if (isSenior) {
    notes.push(
      'Senior Citizen Privilege: Section 80TTB ₹50,000 tax-free interest deduction active on annual interest.',
    );
  }
  if (dicgcExposure > 0) {
    notes.push(
      `Bank FD Credit Risk: ₹${Math.round(dicgcExposure).toLocaleString('en-IN')} exceeds ₹5 Lakh DICGC insurance limit, whereas POTD is 100% sovereign-guaranteed without limit.`,
    );
  } else {
    notes.push('Both instruments qualify for identical Section 80C upfront tax deduction.');
  }

  return {
    depositPrincipalConsidered: principal,
    eligible80cDeduction: deduction80c,
    taxSavedUnder80C: Math.round(taxSaved80c),
    potdAnnualInterestPayout: Math.round(potdAnnualInterest),
    potdTotal5YearInterest: Math.round(potdTotal5YrInterest),
    potdTotalMaturityCorpus: Math.round(potdTotalMaturityCorpus),
    bankFdTotal5YearInterest: Math.round(bankFdTotal5YrInterest),
    bankFdTotalMaturityCorpus: Math.round(bankFdTotalCorpus),
    potdTotalGainAdvantageOverBankFd: Math.round(potdGainAdvantage),
    isSeniorCitizenEligibleFor80Ttb: isSenior,
    section80TtbDeductionAllowed: Math.round(allowed80Ttb),
    potdIs100PercentSovereignBacked: true,
    bankFdDicgcRiskExposureAbove5Lakhs: Math.round(dicgcExposure),
    notes,
  };
}
