export interface TaxDeductionsInput {
  section80C?: number; // Max 1,50,000 (PF, ELSS, PPF, Life Ins)
  section80D?: number; // Max 25,000 / 50,000 (Health insurance)
  hraExemption?: number; // House Rent Allowance
  homeLoanInterest80EEA?: number; // Up to 2,00,000
  nps80CCD1B?: number; // Up to 50,000
}

export interface TaxCalculationDetail {
  grossIncome: number;
  standardDeduction: number;
  totalExemptions: number;
  netTaxableIncome: number;
  taxBeforeCess: number;
  cess: number;
  totalTaxPayable: number;
  effectiveTaxRate: number;
  monthlyTakeHome: number;
}

export interface TaxRegimeComparison {
  grossIncome: number;
  oldRegime: TaxCalculationDetail;
  newRegime: TaxCalculationDetail;
  recommendedRegime: "new" | "old";
  annualTaxDifference: number;
  monthlySavings: number;
  verdictNote: string;
}

export function calculateNewRegimeTax(grossIncome: number): TaxCalculationDetail {
  const standardDeduction = 75000;
  const netTaxableIncome = Math.max(0, grossIncome - standardDeduction);

  let tax = 0;
  // Slabs:
  // 0 - 3,00,000: Nil
  // 3,00,001 - 7,00,000: 5%
  // 7,00,001 - 10,00,000: 10%
  // 10,00,001 - 12,00,000: 15%
  // 12,00,001 - 15,00,000: 20%
  // Above 15,00,000: 30%

  if (netTaxableIncome <= 700000) {
    // 87A rebate makes tax zero for taxable income up to 7 Lakhs
    tax = 0;
  } else {
    // 3L to 7L @ 5% (400,000 * 0.05 = 20,000)
    tax += Math.min(Math.max(0, netTaxableIncome - 300000), 400000) * 0.05;

    // 7L to 10L @ 10% (300,000 * 0.10 = 30,000)
    if (netTaxableIncome > 700000) {
      tax += Math.min(Math.max(0, netTaxableIncome - 700000), 300000) * 0.10;
    }

    // 10L to 12L @ 15% (200,000 * 0.15 = 30,000)
    if (netTaxableIncome > 1000000) {
      tax += Math.min(Math.max(0, netTaxableIncome - 1000000), 200000) * 0.15;
    }

    // 12L to 15L @ 20% (300,000 * 0.20 = 60,000)
    if (netTaxableIncome > 1200000) {
      tax += Math.min(Math.max(0, netTaxableIncome - 1200000), 300000) * 0.20;
    }

    // Above 15L @ 30%
    if (netTaxableIncome > 1500000) {
      tax += (netTaxableIncome - 1500000) * 0.30;
    }
  }

  const cess = Math.round(tax * 0.04);
  const totalTaxPayable = Math.round(tax + cess);
  const effectiveTaxRate = grossIncome > 0 ? Math.round((totalTaxPayable / grossIncome) * 1000) / 10 : 0;
  const monthlyTakeHome = Math.round((grossIncome - totalTaxPayable) / 12);

  return {
    grossIncome,
    standardDeduction,
    totalExemptions: 0,
    netTaxableIncome,
    taxBeforeCess: Math.round(tax),
    cess,
    totalTaxPayable,
    effectiveTaxRate,
    monthlyTakeHome,
  };
}

export function calculateOldRegimeTax(
  grossIncome: number,
  deductions: TaxDeductionsInput = {}
): TaxCalculationDetail {
  const standardDeduction = 50000;
  const sec80C = Math.min(150000, Math.max(0, deductions.section80C ?? 150000));
  const sec80D = Math.min(50000, Math.max(0, deductions.section80D ?? 25000));
  const hra = Math.max(0, deductions.hraExemption ?? 120000);
  const homeLoan = Math.min(200000, Math.max(0, deductions.homeLoanInterest80EEA ?? 0));
  const nps = Math.min(50000, Math.max(0, deductions.nps80CCD1B ?? 50000));

  const totalExemptions = sec80C + sec80D + hra + homeLoan + nps;
  const netTaxableIncome = Math.max(0, grossIncome - standardDeduction - totalExemptions);

  let tax = 0;
  if (netTaxableIncome <= 500000) {
    tax = 0; // Section 87A rebate for income up to 5 Lakhs
  } else {
    // 2.5L to 5L @ 5% (250,000 * 0.05 = 12,500)
    tax += Math.min(Math.max(0, netTaxableIncome - 250000), 250000) * 0.05;

    // 5L to 10L @ 20% (500,000 * 0.20 = 100,000)
    if (netTaxableIncome > 500000) {
      tax += Math.min(Math.max(0, netTaxableIncome - 500000), 500000) * 0.20;
    }

    // Above 10L @ 30%
    if (netTaxableIncome > 1000000) {
      tax += (netTaxableIncome - 1000000) * 0.30;
    }
  }

  const cess = Math.round(tax * 0.04);
  const totalTaxPayable = Math.round(tax + cess);
  const effectiveTaxRate = grossIncome > 0 ? Math.round((totalTaxPayable / grossIncome) * 1000) / 10 : 0;
  const monthlyTakeHome = Math.round((grossIncome - totalTaxPayable) / 12);

  return {
    grossIncome,
    standardDeduction,
    totalExemptions,
    netTaxableIncome,
    taxBeforeCess: Math.round(tax),
    cess,
    totalTaxPayable,
    effectiveTaxRate,
    monthlyTakeHome,
  };
}

export function compareTaxRegimes(
  grossAnnualIncome: number = 1500000,
  deductions: TaxDeductionsInput = {}
): TaxRegimeComparison {
  const newRegime = calculateNewRegimeTax(grossAnnualIncome);
  const oldRegime = calculateOldRegimeTax(grossAnnualIncome, deductions);

  const diff = Math.abs(newRegime.totalTaxPayable - oldRegime.totalTaxPayable);
  const monthlySavings = Math.round(diff / 12);

  let recommendedRegime: "new" | "old" = "new";
  let verdictNote = "";

  if (newRegime.totalTaxPayable < oldRegime.totalTaxPayable) {
    recommendedRegime = "new";
    verdictNote = `New Regime saves you ₹${diff.toLocaleString("en-IN")} annually with lower slab rates and ₹75k standard deduction.`;
  } else if (oldRegime.totalTaxPayable < newRegime.totalTaxPayable) {
    recommendedRegime = "old";
    verdictNote = `Old Regime saves you ₹${diff.toLocaleString("en-IN")} due to high 80C, 80D, and HRA/housing exemptions.`;
  } else {
    recommendedRegime = "new";
    verdictNote = "Both regimes yield identical tax. New Regime is recommended for simpler zero-paperwork filing.";
  }

  return {
    grossIncome: grossAnnualIncome,
    oldRegime,
    newRegime,
    recommendedRegime,
    annualTaxDifference: diff,
    monthlySavings,
    verdictNote,
  };
}

