export interface ReverseMortgageInput {
  propertyMarketValueInr: number; // e.g. ₹1,20,00,000 (₹1.2 Crore)
  primaryBorrowerAgeYears: number; // Must be >= 60
  loanTenureYears?: number; // Typically 10, 15, or 20 years
  lenderInterestRatePct?: number; // e.g. 9.5% p.a.
  investorTaxSlabPct?: number; // For Section 10(43) tax savings, default 30%
}

export interface ReverseMortgageReport {
  propertyMarketValueInr: number;
  eligibleLtvPct: number; // 60% for age 60-70, 70% for 71-80, 80% for 80+
  maxEligibleLoanAmountInr: number;
  monthlyTaxFreeAnnuityInr: number;
  annualTaxFreeCashflowInr: number;
  loanTenureYears: number;
  totalCashDisbursedOverTenureInr: number;
  section10_43TaxExemptStatus: string;
  annualTaxSavedVsPensionInr: number;
  borrowerProtections: string;
}

export const RML_MIN_AGE_YEARS = 60;
export const DEFAULT_RML_TENURE_YEARS = 15;

/**
 * Models NHB Reverse Mortgage Loan (RML) for senior citizens (age 60+),
 * calculating tax-free monthly annuity cashflows under Section 10(43) of Income Tax Act.
 */
export function calculateReverseMortgage(input: ReverseMortgageInput): ReverseMortgageReport {
  const propVal = Math.max(1000000, input.propertyMarketValueInr);
  const age = Math.max(RML_MIN_AGE_YEARS, input.primaryBorrowerAgeYears);
  const tenure = input.loanTenureYears ?? DEFAULT_RML_TENURE_YEARS;
  const slabRate = ((input.investorTaxSlabPct ?? 30) / 100) * 1.04;

  // LTV scale based on age
  let ltvPct = 60;
  if (age >= 80) ltvPct = 80;
  else if (age >= 70) ltvPct = 70;

  const maxLoan = Math.round(propVal * (ltvPct / 100));
  const totalMonths = tenure * 12;

  // Monthly annuity without interest erosion during disbursement
  // RML disburses steady equal tranches from eligible principal
  const monthlyAnnuity = Math.round(maxLoan / totalMonths);
  const annualCashflow = monthlyAnnuity * 12;
  const totalDisbursed = monthlyAnnuity * totalMonths;

  // Tax saved under Section 10(43) compared to taxable pension or annuity income
  const annualTaxSaved = Math.round(annualCashflow * slabRate);

  return {
    propertyMarketValueInr: propVal,
    eligibleLtvPct: ltvPct,
    maxEligibleLoanAmountInr: maxLoan,
    monthlyTaxFreeAnnuityInr: monthlyAnnuity,
    annualTaxFreeCashflowInr: annualCashflow,
    loanTenureYears: tenure,
    totalCashDisbursedOverTenureInr: totalDisbursed,
    section10_43TaxExemptStatus: '100% EXEMPT under Section 10(43) of Income Tax Act (Loan installments are not income).',
    annualTaxSavedVsPensionInr: annualTaxSaved,
    borrowerProtections: 'Guaranteed lifetime right to reside in home without eviction. Heirs retain first right to redeem property by settling loan without auction.',
  };
}
