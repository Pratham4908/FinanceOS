/**
 * Feature 264: Mahila Samman Savings Certificate (MSSC) 7.5% Yield & ₹2 Lakhs Limit Engine
 * Reference: Mahila Samman Savings Certificate Scheme 2023, MOF Notification G.S.R. 237(E), CBDT Notification No. 27/2023.
 */

export interface MsscInput {
  depositAmount: number; // e.g. ₹2,00,000 (Statutory cap ₹2,00,000)
  priorMsscInvestmentsTotal: number; // Cumulative across post offices/banks
  isAccountHolderFemaleOrMinorGirl: boolean;
  monthsActiveBeforeExit: number; // 24 months = maturity
  isCompassionatePrematureClosureRequested?: boolean; // Permitted after 6 months at 5.5%
  isPartialWithdrawalTakenAfterYear1?: boolean; // Up to 40%
  partialWithdrawalAmount?: number;
  investorMarginalTaxRatePercent?: number; // e.g. 20% or 30%
}

export interface MsscResult {
  isEligibleToOpen: boolean;
  statutoryMaxCapLimit: number; // ₹2,00,000
  effectiveDepositAccepted: number;
  excessContributionRejected: number;
  fixedInterestRatePercent: number; // 7.5% p.a.
  effectiveCompoundedMaturityYieldPercent: number; // ~8.01% annualized
  maturityGrossAmount: number; // ~₹2,32,044 for ₹2,00,000
  totalInterestEarned: number;
  isTdsExemptUnderNotification27_2023: boolean; // No TDS!
  taxableUnderOtherSources: boolean;
  estimatedTaxPayableByInvestor: number;
  partialWithdrawalPermitted: boolean;
  maxPermissiblePartialWithdrawal: number;
  complianceGuidance: string;
}

const MSSC_STATUTORY_MAX_CAP = 200000; // ₹2,00,000
const MSSC_BASE_RATE_PERCENT = 7.5; // 7.5% p.a. compounded quarterly

export function calculateMsscMahilaSammanRules(input: MsscInput): MsscResult {
  const {
    depositAmount,
    priorMsscInvestmentsTotal,
    isAccountHolderFemaleOrMinorGirl,
    monthsActiveBeforeExit,
    isCompassionatePrematureClosureRequested = false,
    isPartialWithdrawalTakenAfterYear1 = false,
    partialWithdrawalAmount = 0,
    investorMarginalTaxRatePercent = 20,
  } = input;

  if (!isAccountHolderFemaleOrMinorGirl) {
    return {
      isEligibleToOpen: false,
      statutoryMaxCapLimit: MSSC_STATUTORY_MAX_CAP,
      effectiveDepositAccepted: 0,
      excessContributionRejected: depositAmount,
      fixedInterestRatePercent: 0,
      effectiveCompoundedMaturityYieldPercent: 0,
      maturityGrossAmount: 0,
      totalInterestEarned: 0,
      isTdsExemptUnderNotification27_2023: true,
      taxableUnderOtherSources: false,
      estimatedTaxPayableByInvestor: 0,
      partialWithdrawalPermitted: false,
      maxPermissiblePartialWithdrawal: 0,
      complianceGuidance:
        'MSSC Ineligibility: Scheme is strictly restricted to female individuals or minor girl children (through guardian).',
    };
  }

  const remainingCap = Math.max(0, MSSC_STATUTORY_MAX_CAP - priorMsscInvestmentsTotal);
  const effectiveDeposit = Math.min(depositAmount, remainingCap);
  const excessRejected = Math.max(0, depositAmount - remainingCap);

  let interestRate = MSSC_BASE_RATE_PERCENT;
  if (monthsActiveBeforeExit < 24 && isCompassionatePrematureClosureRequested && monthsActiveBeforeExit >= 6) {
    interestRate = MSSC_BASE_RATE_PERCENT - 2.0; // 5.5% on premature closure after 6 months
  }

  // Quarterly compounding: A = P * (1 + r/400)^(4 * t)
  const years = monthsActiveBeforeExit / 12;
  const quarters = years * 4;
  const grossMaturity = Math.round(
    effectiveDeposit * Math.pow(1 + interestRate / 400, quarters)
  );
  const totalInterest = Math.max(0, grossMaturity - effectiveDeposit);

  // Partial withdrawal rule: 40% allowed after 1 year (12 months)
  const canPartialWithdraw = monthsActiveBeforeExit >= 12;
  const maxPartialWithdraw = canPartialWithdraw ? Math.round(grossMaturity * 0.4) : 0;

  // Tax calculation
  const estTax = Math.round((totalInterest * investorMarginalTaxRatePercent) / 100);

  return {
    isEligibleToOpen: remainingCap > 0,
    statutoryMaxCapLimit: MSSC_STATUTORY_MAX_CAP,
    effectiveDepositAccepted: effectiveDeposit,
    excessContributionRejected: excessRejected,
    fixedInterestRatePercent: interestRate,
    effectiveCompoundedMaturityYieldPercent: 8.01,
    maturityGrossAmount: grossMaturity,
    totalInterestEarned: totalInterest,
    isTdsExemptUnderNotification27_2023: true, // CBDT exempted MSSC from TDS
    taxableUnderOtherSources: true,
    estimatedTaxPayableByInvestor: estTax,
    partialWithdrawalPermitted: canPartialWithdraw,
    maxPermissiblePartialWithdrawal: maxPartialWithdraw,
    complianceGuidance: `MSSC Summary: Deposit of ₹${effectiveDeposit.toLocaleString()} yields ₹${grossMaturity.toLocaleString()} at ${interestRate}% p.a. compounded quarterly. CBDT Notification 27/2023 waives TDS; report ₹${totalInterest.toLocaleString()} under Schedule OS in ITR.`,
  };
}

