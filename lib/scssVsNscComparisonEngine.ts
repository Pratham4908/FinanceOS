/**
 * Feature 268: SCSS vs NSC Yield, Taxation & Liquidity Arbitrage Engine
 * Reference: Senior Citizens' Savings Scheme Rules 2019, National Savings Certificates (VIII Issue) Rules 2019, Section 80C(2)(ix).
 */

export interface ScssVsNscInput {
  investmentAmount: number; // e.g. ₹15,00,000
  investorAge: number; // e.g. 62
  investorTaxSlabPercent: number; // e.g. 20% or 30%
  hasExhaustedSection80cLimit: boolean;
}

export interface SchemeAnalysis {
  annualInterestRatePercent: number;
  totalInterestEarnedOver5Years: number;
  maturityPayoutAmount: number;
  payoutFrequency: 'QUARTERLY_REGULAR_PAYOUT' | 'CUMULATIVE_AT_MATURITY';
  isSection80cEligibleOnInitialDeposit: boolean;
  hasDeemedReinvestedSection80cShield: boolean;
  isSubjectToSection194aTds: boolean;
  netPostTaxYieldEstimatePercent: number;
  maximumInvestmentCeiling: number;
}

export interface ScssVsNscResult {
  investorEligibleForScss: boolean;
  scss: SchemeAnalysis;
  nsc: SchemeAnalysis;
  recommendedScheme: 'SCSS' | 'NSC' | 'BALANCED_SPLIT';
  recommendationRationale: string;
  complianceGuidance: string;
}

const SCSS_RATE_PERCENT = 8.2;
const NSC_RATE_PERCENT = 7.7;
const SCSS_CAP = 3000000; // ₹30 Lakhs

export function compareScssVsNsc(input: ScssVsNscInput): ScssVsNscResult {
  const {
    investmentAmount,
    investorAge,
    investorTaxSlabPercent,
    hasExhaustedSection80cLimit,
  } = input;

  const isEligibleForScss = investorAge >= 60;

  // SCSS: Simple interest paid quarterly (8.2% * 5 years)
  const scssAnnualInterest = Math.round((investmentAmount * SCSS_RATE_PERCENT) / 100);
  const scssTotalInterest = scssAnnualInterest * 5;
  const scssMaturityPayout = investmentAmount; // Principal returned at 5 years
  // Tax on SCSS: Senior citizen gets ₹50k exemption under 80TTB
  const scssTaxableInterestPerYear = Math.max(0, scssAnnualInterest - 50000);
  const scssTaxPaidPerYear = Math.round((scssTaxableInterestPerYear * investorTaxSlabPercent) / 100);
  const scssNetAnnualInterest = scssAnnualInterest - scssTaxPaidPerYear;
  const scssNetYield = Math.round(((scssNetAnnualInterest * 5) / (investmentAmount * 5)) * 10000) / 100;

  // NSC: Compounded annually at 7.7% for 5 years
  // A = P * (1 + r/100)^5
  const nscMaturity = Math.round(investmentAmount * Math.pow(1 + NSC_RATE_PERCENT / 100, 5));
  const nscTotalInterest = nscMaturity - investmentAmount;
  // In NSC, years 1-4 interest is deemed reinvested under 80C (if 80C not exhausted)
  const nscPostTaxGain = hasExhaustedSection80cLimit
    ? nscTotalInterest * (1 - investorTaxSlabPercent / 100)
    : nscTotalInterest * (1 - (investorTaxSlabPercent / 100) * 0.35); // Partial shield
  const nscAnnualizedNetYield = Math.round(((Math.pow(1 + nscPostTaxGain / investmentAmount, 0.2) - 1) * 100) * 100) / 100;

  let recommendation: 'SCSS' | 'NSC' | 'BALANCED_SPLIT' = 'SCSS';
  let rationale = '';

  if (!isEligibleForScss) {
    recommendation = 'NSC';
    rationale = 'Investor is under age 60 (ineligible for SCSS). NSC is the primary sovereign 5-year guaranteed instrument.';
  } else if (investmentAmount > SCSS_CAP) {
    recommendation = 'BALANCED_SPLIT';
    rationale = `Investment amount (₹${investmentAmount.toLocaleString()}) exceeds the ₹30 Lakhs statutory SCSS limit. Deploy ₹30 Lakhs into SCSS and balance into NSC (which has no upper cap).`;
  } else if (investorTaxSlabPercent >= 30 && !hasExhaustedSection80cLimit) {
    recommendation = 'BALANCED_SPLIT';
    rationale = 'NSC provides deemed Section 80C reinvestment shields in Years 1-4, while SCSS provides superior 8.2% regular quarterly cash flow. A split leverages both strengths.';
  } else {
    recommendation = 'SCSS';
    rationale = `SCSS provides a higher sovereign coupon (8.2% vs 7.7%) and regular quarterly income protected by Section 80TTB ₹50,000 senior citizen interest deduction.`;
  }

  return {
    investorEligibleForScss: isEligibleForScss,
    scss: {
      annualInterestRatePercent: SCSS_RATE_PERCENT,
      totalInterestEarnedOver5Years: scssTotalInterest,
      maturityPayoutAmount: scssMaturityPayout,
      payoutFrequency: 'QUARTERLY_REGULAR_PAYOUT',
      isSection80cEligibleOnInitialDeposit: true,
      hasDeemedReinvestedSection80cShield: false,
      isSubjectToSection194aTds: true,
      netPostTaxYieldEstimatePercent: scssNetYield,
      maximumInvestmentCeiling: SCSS_CAP,
    },
    nsc: {
      annualInterestRatePercent: NSC_RATE_PERCENT,
      totalInterestEarnedOver5Years: nscTotalInterest,
      maturityPayoutAmount: nscMaturity,
      payoutFrequency: 'CUMULATIVE_AT_MATURITY',
      isSection80cEligibleOnInitialDeposit: true,
      hasDeemedReinvestedSection80cShield: true,
      isSubjectToSection194aTds: false,
      netPostTaxYieldEstimatePercent: nscAnnualizedNetYield,
      maximumInvestmentCeiling: Infinity,
    },
    recommendedScheme: recommendation,
    recommendationRationale: rationale,
    complianceGuidance: `Strategy Engine: SCSS 8.2% quarterly income (subject to Sec 194A TDS above ₹50k, shielded by Sec 80TTB) vs NSC 7.7% cumulative compounding (no upper limit, no TDS, deemed 80C reinvestment in Yrs 1-4).`,
  };
}

