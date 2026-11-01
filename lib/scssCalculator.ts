export interface ScssParameters {
  depositAmount: number; // ₹1,000 to ₹30,00,000
  annualInterestRatePct?: number; // currently 8.2% p.a.
  seniorAge?: number; // 60+
}

export interface ScssReport {
  depositAmount: number;
  annualInterestRatePct: number;
  tenureYears: number; // 5 years base
  quarterlyPayoutInr: number; // paid on 1st of April, July, October, January
  monthlyEquivalentCashFlowInr: number;
  annualPayoutInr: number;
  fiveYearTotalInterestPayoutInr: number;
  maturityTotalInr: number; // principal + all interest
  section80cTaxDeduction: number; // up to ₹1,50,000
  section80ttbInterestExemption: number; // up to ₹50,000 for senior citizens
  taxableInterestAnnualInr: number;
  tdsApplicable: boolean; // TDS deducted under Sec 194A if interest > ₹50,000/yr
  quarterlyPayoutCalendar: string[];
}

export const CURRENT_SCSS_RATE_PCT = 8.2;
export const MAX_SCSS_DEPOSIT = 3000000; // ₹30 Lakhs statutory limit
export const MIN_SCSS_DEPOSIT = 1000;

export function calculateScss(params: ScssParameters): ScssReport {
  const deposit = Math.min(MAX_SCSS_DEPOSIT, Math.max(MIN_SCSS_DEPOSIT, params.depositAmount));
  const rate = (params.annualInterestRatePct || CURRENT_SCSS_RATE_PCT) / 100;
  const tenure = 5;

  // SCSS interest is calculated quarterly and credited on the first working day of April, July, October, January
  const annualPayout = Math.round(deposit * rate);
  const quarterlyPayout = Math.round(annualPayout / 4);
  const monthlyEquivalent = Math.round(annualPayout / 12);
  const fiveYearTotalInterest = annualPayout * tenure;
  const maturityTotal = deposit + fiveYearTotalInterest;

  // Tax deductions
  const section80c = Math.min(150000, deposit);
  const section80ttb = Math.min(50000, annualPayout);
  const taxableInterest = Math.max(0, annualPayout - section80ttb);
  const tdsApplicable = annualPayout > 50000;

  return {
    depositAmount: deposit,
    annualInterestRatePct: params.annualInterestRatePct || CURRENT_SCSS_RATE_PCT,
    tenureYears: tenure,
    quarterlyPayoutInr: quarterlyPayout,
    monthlyEquivalentCashFlowInr: monthlyEquivalent,
    annualPayoutInr: annualPayout,
    fiveYearTotalInterestPayoutInr: fiveYearTotalInterest,
    maturityTotalInr: maturityTotal,
    section80cTaxDeduction: section80c,
    section80ttbInterestExemption: section80ttb,
    taxableInterestAnnualInr: taxableInterest,
    tdsApplicable,
    quarterlyPayoutCalendar: [
      "1st April (Q4 Interest)",
      "1st July (Q1 Interest)",
      "1st October (Q2 Interest)",
      "1st January (Q3 Interest)",
    ],
  };
}

