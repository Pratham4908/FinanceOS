/**
 * Feature 347: Section 80C vs 80CCD(1B) vs 80CCD(2) National Pension System (NPS) Deductions Optimizer
 *
 * Statutory References:
 * - Section 80CCD(1) of the Income-tax Act, 1961 (Individual contribution within 80CCE cap).
 * - Section 80CCD(1B) (Exclusive additional ₹50,000 deduction outside 80CCE).
 * - Section 80CCD(2) (Employer contribution - 14% Govt / 14% Private New Regime Budget 2024).
 * - Section 80CCE (Aggregate ₹1,50,000 ceiling on 80C + 80CCC + 80CCD(1)).
 * - Section 17(2)(vii) (₹7,50,000 annual cap on employer's contribution to EPF + NPS + Superannuation).
 * - Finance (No. 2) Act, 2024 Amendment (Private sector 80CCD(2) cap increased from 10% to 14% under New Tax Regime Sec 115BAC).
 */

export type EmploymentType = 'SALARIED_PRIVATE' | 'SALARIED_GOVERNMENT' | 'SELF_EMPLOYED';
export type TaxRegimeChoice = 'OLD_REGIME' | 'NEW_REGIME_115BAC';

export interface NpsOptimizerInput {
  employmentType: EmploymentType;
  taxRegime: TaxRegimeChoice;
  basicSalaryPlusDa: number; // For salaried
  grossTotalIncome: number;
  existingOther80cInvestments: number; // PPF, EPF, ELSS, etc.
  employeeNpsContribution: number;
  employerNpsContribution: number;
  marginalTaxBracketPercent: number; // e.g. 30%
}

export interface NpsOptimizerResult {
  section80ccd1Allowed: number; // Subject to salary/GTI % and 80CCE ₹1.5L cap
  section80ccd1bAllowed: number; // Exclusive up to ₹50k (Old regime only)
  section80ccd2Allowed: number; // Employer contribution allowed in both regimes
  totalNpsDeductionsClaimed: number;
  annualTaxSaved: number;
  isPrivate14PercentNewRegimeApplicable: boolean;
  employerContributionCapPercent: number;
  notes: string[];
}

export const SECTION_80CCD_1B_MAX = 50000;
export const SECTION_80CCE_MAX = 150000;

export function calculateNpsSection80ccdOptimization(input: NpsOptimizerInput): NpsOptimizerResult {
  const notes: string[] = [];
  const basic = Math.max(0, input.basicSalaryPlusDa);
  const gti = Math.max(0, input.grossTotalIncome);
  const other80c = Math.max(0, input.existingOther80cInvestments);
  const empContrib = Math.max(0, input.employeeNpsContribution);
  const employerContrib = Math.max(0, input.employerNpsContribution);
  const taxRate = (input.marginalTaxBracketPercent || 30) / 100;

  // New Regime restricts 80CCD(1) and 80CCD(1B); allows ONLY 80CCD(2)
  if (input.taxRegime === 'NEW_REGIME_115BAC') {
    notes.push('New Tax Regime (Section 115BAC) disallows Section 80CCD(1) and Section 80CCD(1B).');
    
    // Employer contribution rate under New Regime
    // Govt: 14%; Private: 14% (Budget 2024 enhancement!)
    const employerRate = 0.14;
    const maxEmployerAllowed = basic * employerRate;
    const allowed80ccd2 = Math.min(employerContrib, maxEmployerAllowed);

    notes.push(
      `Budget 2024 Private Sector Parity: Section 80CCD(2) deduction allowed up to 14% of Basic + DA (₹${Math.round(maxEmployerAllowed).toLocaleString('en-IN')}) under New Tax Regime.`,
    );

    const taxSaved = allowed80ccd2 * taxRate;
    return {
      section80ccd1Allowed: 0,
      section80ccd1bAllowed: 0,
      section80ccd2Allowed: Math.round(allowed80ccd2),
      totalNpsDeductionsClaimed: Math.round(allowed80ccd2),
      annualTaxSaved: Math.round(taxSaved),
      isPrivate14PercentNewRegimeApplicable: input.employmentType === 'SALARIED_PRIVATE',
      employerContributionCapPercent: 14,
      notes,
    };
  }

  // --- OLD TAX REGIME LOGIC ---
  // Step 1: Optimize 80CCD(1B) first: carve out up to ₹50,000 from employee contribution
  const allowed80ccd1b = Math.min(empContrib, SECTION_80CCD_1B_MAX);
  const remainingEmpContrib = Math.max(0, empContrib - allowed80ccd1b);

  // Step 2: Evaluate 80CCD(1) on remaining contribution
  let maxStatutory80ccd1 = 0;
  if (input.employmentType === 'SELF_EMPLOYED') {
    maxStatutory80ccd1 = gti * 0.20; // 20% of GTI
  } else {
    maxStatutory80ccd1 = basic * 0.10; // 10% of Basic + DA
  }

  const eligibleFor80ccd1 = Math.min(remainingEmpContrib, maxStatutory80ccd1);
  const headroomIn80cce = Math.max(0, SECTION_80CCE_MAX - other80c);
  const allowed80ccd1 = Math.min(eligibleFor80ccd1, headroomIn80cce);

  // Step 3: Evaluate Section 80CCD(2) for employer contribution
  let employerCapPercent = 0.10; // 10% for private in Old regime
  if (input.employmentType === 'SALARIED_GOVERNMENT') {
    employerCapPercent = 0.14; // 14% for Central/State govt
  }

  const maxEmployerAllowedOld = basic * employerCapPercent;
  const allowed80ccd2 = Math.min(employerContrib, maxEmployerAllowedOld);

  notes.push(
    `Section 80CCD(1B) utilized: ₹${Math.round(allowed80ccd1b).toLocaleString('en-IN')} (Independent ₹50,000 window).`,
  );
  notes.push(
    `Section 80CCD(1) claim: ₹${Math.round(allowed80ccd1).toLocaleString('en-IN')} (capped by ₹1.5L aggregate 80CCE headroom).`,
  );
  if (input.employmentType !== 'SELF_EMPLOYED') {
    notes.push(
      `Section 80CCD(2) Employer Contribution: ₹${Math.round(allowed80ccd2).toLocaleString('en-IN')} (${(employerCapPercent * 100).toFixed(0)}% statutory ceiling).`,
    );
  }

  const totalDeduction = allowed80ccd1 + allowed80ccd1b + allowed80ccd2;
  const totalTaxSaved = totalDeduction * taxRate;

  return {
    section80ccd1Allowed: Math.round(allowed80ccd1),
    section80ccd1bAllowed: Math.round(allowed80ccd1b),
    section80ccd2Allowed: Math.round(allowed80ccd2),
    totalNpsDeductionsClaimed: Math.round(totalDeduction),
    annualTaxSaved: Math.round(totalTaxSaved),
    isPrivate14PercentNewRegimeApplicable: false,
    employerContributionCapPercent: employerCapPercent * 100,
    notes,
  };
}
