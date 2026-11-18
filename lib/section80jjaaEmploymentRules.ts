/**
 * Feature 341: Section 80JJAA New Employment Generation 30% Additional Employee Cost Deduction Engine
 *
 * Statutory References:
 * - Section 80JJAA of the Income-tax Act, 1961.
 * - Income-tax Rule 19AB & Form 10DA (Chartered Accountant Audit Report).
 *
 * Key Statutory Rules:
 * 1. Scope: Business entities subject to tax audit under Section 44AB generating new regular employment.
 * 2. 30% Additional Deduction: Assessee is entitled to an EXTRA 30% deduction of the additional employee cost
 *    incurred on new eligible regular employees, on top of normal salary expense.
 * 3. 3-Year Consecutive Benefit: 30% per year for 3 consecutive assessment years (Total 90% statutory incentive!).
 * 4. Qualifying Employee Criteria:
 *    - Monthly emoluments cannot exceed ₹25,000.
 *    - Must be employed for at least 240 days in the previous year (or 150 days for apparel/footwear/leather).
 *    - Must participate in a Recognized Provident Fund (EPF/RPF).
 *    - Must represent a net addition to the total workforce count.
 * 5. Ineligible Employees: Casual/contractual labour without EPF, employees earning > ₹25,000/month,
 *    or employees whose EPF contribution is wholly paid by the Central Government.
 * 6. Audit Report in Form 10DA: Mandatory electronic certification by an accountant.
 */

export type IndustrySector = 'GENERAL_MANUFACTURING_OR_SERVICES' | 'APPAREL_FOOTWEAR_LEATHER';

export interface NewEmployeeProfile {
  employeeId: string;
  monthlyEmoluments: number; // Must be <= ₹25,000
  daysEmployedInFy: number; // >= 240 (or 150 for apparel)
  participatesInEpf: boolean;
  isGovernmentPaidEps: boolean;
}

export interface Section80jjaaInput {
  isSubjectToSection44AbAudit: boolean;
  industrySector: IndustrySector;
  hasNetWorkforceIncreaseOverPrecedingYear: boolean;
  hasFurnishedForm10DaAudit: boolean;
  newEmployees: NewEmployeeProfile[];
  corporateTaxRate: number; // e.g. 0.25
}

export interface Section80jjaaResult {
  isEligible: boolean;
  disqualificationReason?: string;
  totalNewEmployeesEvaluated: number;
  qualifyingEmployeesCount: number;
  disqualifiedEmployeesCount: number;
  annualAdditionalEmployeeCost: number;
  deductionPerYear30Percent: number;
  total3YearCumulativeDeduction90Percent: number;
  annualTaxSaved: number;
  threeYearTotalTaxSaved: number;
  notes: string[];
}

export const SECTION_80JJAA_SALARY_CAP = 25000; // ₹25k/month

export function calculateSection80jjaaDeduction(input: Section80jjaaInput): Section80jjaaResult {
  const notes: string[] = [];

  // Rule 1: Section 44AB tax audit requirement
  if (!input.isSubjectToSection44AbAudit) {
    return {
      isEligible: false,
      disqualificationReason:
        'Section 80JJAA is exclusively available to businesses to which tax audit under Section 44AB applies.',
      totalNewEmployeesEvaluated: input.newEmployees.length,
      qualifyingEmployeesCount: 0,
      disqualifiedEmployeesCount: input.newEmployees.length,
      annualAdditionalEmployeeCost: 0,
      deductionPerYear30Percent: 0,
      total3YearCumulativeDeduction90Percent: 0,
      annualTaxSaved: 0,
      threeYearTotalTaxSaved: 0,
      notes: ['Taxpayer not subject to Section 44AB audit.'],
    };
  }

  // Rule 2: Net workforce increase over preceding year
  if (!input.hasNetWorkforceIncreaseOverPrecedingYear) {
    return {
      isEligible: false,
      disqualificationReason:
        'There is no net increase in the total number of regular employees over the preceding financial year. Section 80JJAA requires a net addition to the workforce.',
      totalNewEmployeesEvaluated: input.newEmployees.length,
      qualifyingEmployeesCount: 0,
      disqualifiedEmployeesCount: input.newEmployees.length,
      annualAdditionalEmployeeCost: 0,
      deductionPerYear30Percent: 0,
      total3YearCumulativeDeduction90Percent: 0,
      annualTaxSaved: 0,
      threeYearTotalTaxSaved: 0,
      notes: ['No net workforce expansion.'],
    };
  }

  // Rule 3: Form 10DA audit report
  if (!input.hasFurnishedForm10DaAudit) {
    return {
      isEligible: false,
      disqualificationReason:
        'Mandatory Form 10DA report from an accountant has not been furnished before the ITR filing due date.',
      totalNewEmployeesEvaluated: input.newEmployees.length,
      qualifyingEmployeesCount: 0,
      disqualifiedEmployeesCount: input.newEmployees.length,
      annualAdditionalEmployeeCost: 0,
      deductionPerYear30Percent: 0,
      total3YearCumulativeDeduction90Percent: 0,
      annualTaxSaved: 0,
      threeYearTotalTaxSaved: 0,
      notes: ['Missing Form 10DA certification.'],
    };
  }

  // Minimum days threshold: 240 days (150 days for apparel/footwear)
  const minDays = input.industrySector === 'APPAREL_FOOTWEAR_LEATHER' ? 150 : 240;

  let qualifyingCount = 0;
  let disqualifiedCount = 0;
  let annualAdditionalCost = 0;

  for (const emp of input.newEmployees) {
    const isSalaryEligible = emp.monthlyEmoluments <= SECTION_80JJAA_SALARY_CAP;
    const isDaysEligible = emp.daysEmployedInFy >= minDays;
    const isEpfEligible = emp.participatesInEpf && !emp.isGovernmentPaidEps;

    if (isSalaryEligible && isDaysEligible && isEpfEligible) {
      qualifyingCount++;
      // Cost for the year = monthlyEmoluments * (days / 30)
      const empYearlyCost = Math.round(emp.monthlyEmoluments * (emp.daysEmployedInFy / 30));
      annualAdditionalCost += empYearlyCost;
    } else {
      disqualifiedCount++;
    }
  }

  const deductionPerYear = Math.round(annualAdditionalCost * 0.3); // 30%
  const total3YearDeduction = deductionPerYear * 3; // 90%
  const annualTaxSaved = Math.round(deductionPerYear * input.corporateTaxRate * 1.04);
  const threeYearTotalTaxSaved = annualTaxSaved * 3;

  notes.push(
    `Section 80JJAA: ${qualifyingCount} new regular employees qualified (out of ${input.newEmployees.length} evaluated).`,
  );
  notes.push(
    `30% Additional Deduction: ₹${deductionPerYear.toLocaleString('en-IN')}/year for 3 consecutive Assessment Years.`,
  );
  notes.push(
    `Total 3-Year Statutory Shield: ₹${total3YearDeduction.toLocaleString('en-IN')} (90% of eligible employee cost).`,
  );

  return {
    isEligible: qualifyingCount > 0,
    totalNewEmployeesEvaluated: input.newEmployees.length,
    qualifyingEmployeesCount: qualifyingCount,
    disqualifiedEmployeesCount: disqualifiedCount,
    annualAdditionalEmployeeCost: annualAdditionalCost,
    deductionPerYear30Percent: deductionPerYear,
    total3YearCumulativeDeduction90Percent: total3YearDeduction,
    annualTaxSaved,
    threeYearTotalTaxSaved,
    notes,
  };
}
