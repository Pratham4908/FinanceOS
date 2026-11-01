export interface SalaryStructure {
  annualCtc: number;
  monthlyCtc: number;
  // Earnings
  basicMonthly: number;
  hraMonthly: number;
  specialAllowanceMonthly: number;
  grossMonthly: number;
  // Deductions
  employeePfMonthly: number;
  employerPfMonthly: number;
  gratuityMonthly: number;
  professionalTaxMonthly: number;
  monthlyTdsTax: number;
  totalDeductionsMonthly: number;
  // Net
  netInHandMonthly: number;
  annualNetInHand: number;
  effectiveTaxRatePct: number;
}

/**
 * Calculates monthly Indian in-hand salary from annual CTC.
 * Standard corporate structure:
 * - Basic: 40% of CTC
 * - HRA: 20% of CTC (50% of Basic)
 * - EPF: 12% of Basic (Employee) + 12% of Basic (Employer part of CTC)
 * - Gratuity: 4.81% of Basic (part of CTC)
 * - Special Allowance: Remainder of CTC
 * - Professional Tax: ₹200/month
 * - New Tax Regime FY 2024-25 (with ₹75,000 standard deduction)
 */
export function calculateSalaryBreakdown(annualCtc: number): SalaryStructure {
  const ctc = Math.max(120000, annualCtc);
  const monthlyCtc = Math.round(ctc / 12);

  // Components
  const basicAnnual = Math.round(ctc * 0.40);
  const basicMonthly = Math.round(basicAnnual / 12);

  const hraAnnual = Math.round(ctc * 0.20);
  const hraMonthly = Math.round(hraAnnual / 12);

  // Provident Fund
  const employeePfMonthly = Math.min(Math.round(basicMonthly * 0.12), basicMonthly * 0.12);
  const employerPfMonthly = employeePfMonthly;

  // Gratuity
  const gratuityMonthly = Math.round(basicMonthly * 0.0481);

  // Remainder is Special Allowance
  const specialAllowanceMonthly = Math.max(
    0,
    monthlyCtc - (basicMonthly + hraMonthly + employerPfMonthly + gratuityMonthly)
  );

  const grossMonthly = basicMonthly + hraMonthly + specialAllowanceMonthly;
  const grossAnnual = grossMonthly * 12;

  // Professional Tax: ₹200/mo (₹2,400/yr)
  const professionalTaxMonthly = 200;

  // Taxable Income (New Regime FY 2024-25: ₹75,000 standard deduction)
  const standardDeduction = 75000;
  const taxableIncome = Math.max(0, grossAnnual - standardDeduction - (professionalTaxMonthly * 12));

  // Slab tax calculation New Regime
  let annualTax = 0;
  if (taxableIncome > 1500000) {
    annualTax += (taxableIncome - 1500000) * 0.30 + 150000;
  } else if (taxableIncome > 1200000) {
    annualTax += (taxableIncome - 1200000) * 0.20 + 90000;
  } else if (taxableIncome > 1000000) {
    annualTax += (taxableIncome - 1000000) * 0.15 + 60000;
  } else if (taxableIncome > 700000) {
    annualTax += (taxableIncome - 700000) * 0.10 + 30000;
  } else if (taxableIncome > 300000) {
    annualTax += (taxableIncome - 300000) * 0.05;
  }

  // Section 87A rebate: zero tax if taxable income <= 7 Lakhs
  if (taxableIncome <= 700000) {
    annualTax = 0;
  } else {
    // 4% health & education cess
    annualTax = Math.round(annualTax * 1.04);
  }

  const monthlyTdsTax = Math.round(annualTax / 12);

  // Total deductions from Gross: Employee PF + PT + TDS
  const totalDeductionsMonthly = employeePfMonthly + professionalTaxMonthly + monthlyTdsTax;
  const netInHandMonthly = Math.max(0, grossMonthly - totalDeductionsMonthly);
  const annualNetInHand = netInHandMonthly * 12;
  const effectiveTaxRatePct = ctc > 0 ? Number(((annualTax / ctc) * 100).toFixed(1)) : 0;

  return {
    annualCtc: ctc,
    monthlyCtc,
    basicMonthly,
    hraMonthly,
    specialAllowanceMonthly,
    grossMonthly,
    employeePfMonthly,
    employerPfMonthly,
    gratuityMonthly,
    professionalTaxMonthly,
    monthlyTdsTax,
    totalDeductionsMonthly,
    netInHandMonthly,
    annualNetInHand,
    effectiveTaxRatePct,
  };
}

/**
 * Calculates the incremental in-hand salary benefit from a raise.
 */
export function calculateHikeBenefit(currentCtc: number, hikeAmount: number) {
  const before = calculateSalaryBreakdown(currentCtc);
  const after = calculateSalaryBreakdown(currentCtc + hikeAmount);
  const monthlyInHandGain = after.netInHandMonthly - before.netInHandMonthly;
  const inHandRealizationPct = hikeAmount > 0 ? Math.round(((monthlyInHandGain * 12) / hikeAmount) * 100) : 0;

  return {
    currentInHand: before.netInHandMonthly,
    newInHand: after.netInHandMonthly,
    monthlyInHandGain,
    inHandRealizationPct,
  };
}

