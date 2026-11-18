/**
 * Feature 334: Section 80LA International Financial Services Centre (IFSC / GIFT City) 100% Tax Holiday
 *
 * Statutory References:
 * - Section 80LA of the Income-tax Act, 1961.
 * - International Financial Services Centres Authority Act, 2019 (IFSCA Act).
 * - Section 115JB & Section 115JC (9% Concessional MAT/AMT for IFSC Units).
 * - Rule 19AE & Form 10CCF (Mandatory Accountant Audit Report).
 *
 * Key Statutory Rules:
 * 1. Eligible Entities: Units located in an International Financial Services Centre (GIFT City Gandhinagar)
 *    having regulatory permission from IFSCA, RBI, SEBI, or IRDAI.
 * 2. 100% Tax Holiday: 100% deduction of income arising from eligible financial activities.
 * 3. 10 Out of 15 Years Flexibility: The assessee can choose any 10 consecutive assessment years
 *    out of a 15-year block beginning with the year in which IFSCA registration was obtained.
 * 4. Eligible Activities: Aircraft leasing, ship leasing, offshore banking, Global In-house Centres (GIC),
 *    Alternative Investment Funds (AIF Cat I, II, III), reinsurance, and fintech.
 * 5. Concessional 9% MAT / AMT: Minimum Alternate Tax reduced from 15% to 9% for IFSC units.
 * 6. Mandatory Audit: Form 10CCF must be electronically filed before the due date of ITR.
 */

export type IfscBusinessActivity =
  | 'AIRCRAFT_OR_SHIP_LEASING'
  | 'OFFSHORE_BANKING_UNIT'
  | 'AIF_FUND_MANAGEMENT'
  | 'REINSURANCE_BRANCH'
  | 'DOMESTIC_NON_IFSC_BRANCH'; // Ineligible

export interface Section80laInput {
  isRegisteredWithIfsca: boolean;
  businessActivity: IfscBusinessActivity;
  yearsSinceIfscaRegistration: number; // 1 to 15
  isYearWithinChosen10YearBlock: boolean;
  hasFurnishedForm10CcfAudit: boolean;
  netIncomeFromIfscOperations: number;
  grossTotalIncome: number;
  isMatApplicable: boolean;
}

export interface Section80laResult {
  isEligible: boolean;
  disqualificationReason?: string;
  netIfscIncome: number;
  deductibleAmount: number;
  taxableIncomeRemaining: number;
  taxSavedAtNormalRate: number;
  matRateApplicablePercent: number; // Concessional 9% vs normal 15%
  estimatedConcessionalMat: number;
  notes: string[];
}

export function calculateSection80laExemption(input: Section80laInput): Section80laResult {
  const notes: string[] = [];
  const income = Math.max(0, input.netIncomeFromIfscOperations);

  // Rule 1: IFSCA registration
  if (!input.isRegisteredWithIfsca || input.businessActivity === 'DOMESTIC_NON_IFSC_BRANCH') {
    return {
      isEligible: false,
      disqualificationReason:
        'Unit is not registered with IFSCA or is a domestic non-IFSC branch. Section 80LA applies strictly to IFSC units located in GIFT City.',
      netIfscIncome: income,
      deductibleAmount: 0,
      taxableIncomeRemaining: input.grossTotalIncome,
      taxSavedAtNormalRate: 0,
      matRateApplicablePercent: 15,
      estimatedConcessionalMat: 0,
      notes: ['Ineligible entity / lack of IFSCA registration.'],
    };
  }

  // Rule 2: 15-year statutory window
  if (input.yearsSinceIfscaRegistration > 15) {
    return {
      isEligible: false,
      disqualificationReason: `Entity has completed ${input.yearsSinceIfscaRegistration} years since registration. The 10-year holiday must fall within the initial 15-year statutory window.`,
      netIfscIncome: income,
      deductibleAmount: 0,
      taxableIncomeRemaining: input.grossTotalIncome,
      taxSavedAtNormalRate: 0,
      matRateApplicablePercent: 15,
      estimatedConcessionalMat: 0,
      notes: ['Exceeded 15-year statutory eligibility window.'],
    };
  }

  // Rule 3: Must be within chosen 10 consecutive years
  if (!input.isYearWithinChosen10YearBlock) {
    return {
      isEligible: false,
      disqualificationReason:
        'Current assessment year is outside the assessee-chosen 10 consecutive assessment years block.',
      netIfscIncome: income,
      deductibleAmount: 0,
      taxableIncomeRemaining: input.grossTotalIncome,
      taxSavedAtNormalRate: 0,
      matRateApplicablePercent: 15,
      estimatedConcessionalMat: 0,
      notes: ['Not opted for tax holiday in this assessment year.'],
    };
  }

  // Rule 4: Mandatory Form 10CCF
  if (!input.hasFurnishedForm10CcfAudit) {
    return {
      isEligible: false,
      disqualificationReason:
        'Mandatory Accountant Audit Report in Form 10CCF was not furnished before the ITR due date.',
      netIfscIncome: income,
      deductibleAmount: 0,
      taxableIncomeRemaining: input.grossTotalIncome,
      taxSavedAtNormalRate: 0,
      matRateApplicablePercent: 15,
      estimatedConcessionalMat: 0,
      notes: ['Missing statutory Form 10CCF audit.'],
    };
  }

  // 100% deduction capped at Gross Total Income
  const deductibleAmount = Math.min(income, Math.max(0, input.grossTotalIncome));
  const taxableIncomeRemaining = Math.max(0, input.grossTotalIncome - deductibleAmount);
  const taxSavedAtNormalRate = Math.round(deductibleAmount * 0.25 * 1.04); // Corporate 25% + cess

  // Concessional 9% MAT for IFSC units under Section 115JB(7)
  const matRateApplicablePercent = input.isMatApplicable ? 9 : 0;
  const estimatedConcessionalMat = input.isMatApplicable ? Math.round(income * 0.09 * 1.04) : 0;

  notes.push('100% Tax Holiday approved under Section 80LA for IFSC GIFT City unit.');
  notes.push('Concessional 9% MAT under Section 115JB(7) applicable to book profits.');
  notes.push(`Assessee active in chosen 10-year block (Year ${input.yearsSinceIfscaRegistration} of 15).`);

  return {
    isEligible: true,
    netIfscIncome: income,
    deductibleAmount,
    taxableIncomeRemaining,
    taxSavedAtNormalRate,
    matRateApplicablePercent,
    estimatedConcessionalMat,
    notes,
  };
}
