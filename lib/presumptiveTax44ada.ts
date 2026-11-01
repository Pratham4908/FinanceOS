export interface PresumptiveTaxConfig {
  grossProfessionalReceipts: number; // up to ₹75 Lakhs
  otherIncome?: number; // interest, dividends, rental
  taxRegime?: "new" | "old";
}

export interface PresumptiveTaxReport {
  grossReceipts: number;
  presumptiveTaxableIncome: number; // 50% flat
  allowableBusinessExpensesDeemed: number; // 50% flat
  standardDeduction: number; // 0 for profession under 44ADA
  totalTaxableIncome: number;
  totalIncomeTaxLiability: number;
  healthAndEducationCess: number; // 4%
  totalTaxPayable: number;
  effectiveTaxRatePct: number;
  advanceTaxDeadline: string; // "15th March"
  advanceTaxPercentageRequired: number; // 100%
  penalInterestSection234CPerMonthIfDelayed: number; // 1% per month on shortfall
}

export const MAX_44ADA_LIMIT = 7500000; // ₹75 Lakhs (95%+ digital mode)

/**
 * Calculates Section 44ADA Presumptive Taxation for Freelancers, Consultants & Tech Professionals.
 */
export function calculatePresumptiveTax(config: PresumptiveTaxConfig): PresumptiveTaxReport {
  const receipts = Math.min(MAX_44ADA_LIMIT, Math.max(0, config.grossProfessionalReceipts));
  const other = Math.max(0, config.otherIncome || 0);

  // Flat 50% presumptive profit rule
  const presumptiveTaxableIncome = Math.round(receipts * 0.5);
  const allowableExpenses = Math.round(receipts * 0.5);
  const totalTaxableIncome = presumptiveTaxableIncome + other;

  // Compute tax under default New Regime (FY 2024-25 / AY 2025-26)
  // Slabs:
  // 0 - 3L: 0%
  // 3L - 7L: 5%
  // 7L - 10L: 10%
  // 10L - 12L: 15%
  // 12L - 15L: 20%
  // > 15L: 30%
  // Section 87A rebate if taxable income <= 7,00,000 (tax becomes 0)
  let rawTax = 0;
  if (totalTaxableIncome <= 700000) {
    rawTax = 0;
  } else {
    let incomeRemaining = totalTaxableIncome;

    // 0 - 3L
    const b1 = Math.min(incomeRemaining, 300000);
    incomeRemaining -= b1;

    // 3L - 7L @ 5%
    if (incomeRemaining > 0) {
      const b2 = Math.min(incomeRemaining, 400000);
      rawTax += b2 * 0.05;
      incomeRemaining -= b2;
    }

    // 7L - 10L @ 10%
    if (incomeRemaining > 0) {
      const b3 = Math.min(incomeRemaining, 300000);
      rawTax += b3 * 0.1;
      incomeRemaining -= b3;
    }

    // 10L - 12L @ 15%
    if (incomeRemaining > 0) {
      const b4 = Math.min(incomeRemaining, 200000);
      rawTax += b4 * 0.15;
      incomeRemaining -= b4;
    }

    // 12L - 15L @ 20%
    if (incomeRemaining > 0) {
      const b5 = Math.min(incomeRemaining, 300000);
      rawTax += b5 * 0.2;
      incomeRemaining -= b5;
    }

    // > 15L @ 30%
    if (incomeRemaining > 0) {
      rawTax += incomeRemaining * 0.3;
    }
  }

  const healthAndEducationCess = Math.round(rawTax * 0.04);
  const totalTaxPayable = Math.round(rawTax + healthAndEducationCess);
  const effectiveTaxRate = receipts > 0 ? Number(((totalTaxPayable / receipts) * 100).toFixed(1)) : 0;
  const penalInterest = Math.round(totalTaxPayable * 0.01);

  return {
    grossReceipts: receipts,
    presumptiveTaxableIncome,
    allowableBusinessExpensesDeemed: allowableExpenses,
    standardDeduction: 0,
    totalTaxableIncome,
    totalIncomeTaxLiability: Math.round(rawTax),
    healthAndEducationCess,
    totalTaxPayable,
    effectiveTaxRatePct: effectiveTaxRate,
    advanceTaxDeadline: "15th March",
    advanceTaxPercentageRequired: 100,
    penalInterestSection234CPerMonthIfDelayed: penalInterest,
  };
}

