/**
 * Feature 363: Section 80GG Rent Paid Deduction Without HRA Rule 11B Calculator
 *
 * Statutory References:
 * - Section 80GG of the Income-tax Act, 1961.
 * - Income-tax Rule 11B & Form 10BA Declaration.
 *
 * Key Statutory Rules:
 * 1. Eligible Assessee:
 *    - Self-employed individual, or
 *    - Salaried employee who is NOT in receipt of any House Rent Allowance (HRA) under Section 10(13A).
 * 2. Strict Real Estate Negative Covenant:
 *    - The taxpayer, their spouse, minor child, or HUF cannot own any residential house at the place
 *      where the taxpayer ordinarily resides or performs duties of office or business.
 *    - If the taxpayer owns a residential house at any other place, it cannot be claimed as self-occupied
 *      under Section 23(2).
 * 3. Tripartite Statutory Formula:
 *    Deduction is the LEAST of the following three amounts:
 *    (a) ₹5,000 per month (₹60,000 per annum statutory cap),
 *    (b) 25% of Adjusted Total Income (ATI),
 *    (c) Actual Rent Paid minus 10% of Adjusted Total Income.
 * 4. Adjusted Total Income (ATI):
 *    - Gross Total Income MINUS Long-Term Capital Gains, Short-Term Capital Gains (111A), and all other
 *      Chapter VI-A deductions (except Section 80GG itself).
 */

export interface Section80ggInput {
  isReceivingAnyHraFromEmployer: boolean;
  isSelfOrSpouseOrChildOwningHomeAtPlaceOfWork: boolean;
  adjustedTotalIncome: number;
  actualMonthlyRentPaid: number;
  monthsRentPaidInFy: number; // 1 to 12
  hasFurnishedForm10Ba: boolean;
  marginalTaxBracketPercent: number; // e.g. 20% or 30%
}

export interface Section80ggResult {
  isEligible: boolean;
  disqualificationReason?: string;
  monthlyRentPaid: number;
  statutoryCapAt5000PerMonth: number;
  twentyFivePercentOfAti: number;
  rentExcessOver10PercentAti: number;
  approvedSection80ggDeduction: number;
  bindingFormulaConstraint: 'STATUTORY_5000_MONTHLY_CAP' | 'TWENTY_FIVE_PERCENT_ATI' | 'RENT_MINUS_10_PERCENT_ATI';
  annualTaxSaved: number;
  notes: string[];
}

export function calculateSection80ggRentDeduction(input: Section80ggInput): Section80ggResult {
  const notes: string[] = [];
  const ati = Math.max(0, input.adjustedTotalIncome);
  const months = Math.min(12, Math.max(1, input.monthsRentPaidInFy));
  const monthlyRent = Math.max(0, input.actualMonthlyRentPaid);
  const totalRentPaid = monthlyRent * months;
  const taxRate = (input.marginalTaxBracketPercent || 20) / 100;

  // Rule 1: HRA Receipt Bar
  if (input.isReceivingAnyHraFromEmployer) {
    return {
      isEligible: false,
      disqualificationReason:
        'Taxpayer receives House Rent Allowance (HRA) from employer. Section 80GG is strictly barred if HRA is received under Section 10(13A).',
      monthlyRentPaid: monthlyRent,
      statutoryCapAt5000PerMonth: 0,
      twentyFivePercentOfAti: 0,
      rentExcessOver10PercentAti: 0,
      approvedSection80ggDeduction: 0,
      bindingFormulaConstraint: 'STATUTORY_5000_MONTHLY_CAP',
      annualTaxSaved: 0,
      notes: ['Disqualified: HRA already received from employer.'],
    };
  }

  // Rule 2: Home ownership at place of work bar
  if (input.isSelfOrSpouseOrChildOwningHomeAtPlaceOfWork) {
    return {
      isEligible: false,
      disqualificationReason:
        'Taxpayer, spouse, or minor child owns a residential property at the place of employment or residence. Barred under Section 80GG(c).',
      monthlyRentPaid: monthlyRent,
      statutoryCapAt5000PerMonth: 0,
      twentyFivePercentOfAti: 0,
      rentExcessOver10PercentAti: 0,
      approvedSection80ggDeduction: 0,
      bindingFormulaConstraint: 'STATUTORY_5000_MONTHLY_CAP',
      annualTaxSaved: 0,
      notes: ['Disqualified: Residential property owned at work location.'],
    };
  }

  // Rule 3: Form 10BA declaration
  if (!input.hasFurnishedForm10Ba) {
    return {
      isEligible: false,
      disqualificationReason:
        'Mandatory electronic declaration in Form 10BA under Rule 11B has not been furnished.',
      monthlyRentPaid: monthlyRent,
      statutoryCapAt5000PerMonth: 0,
      twentyFivePercentOfAti: 0,
      rentExcessOver10PercentAti: 0,
      approvedSection80ggDeduction: 0,
      bindingFormulaConstraint: 'STATUTORY_5000_MONTHLY_CAP',
      annualTaxSaved: 0,
      notes: ['Form 10BA declaration required under Rule 11B.'],
    };
  }

  // Tripartite Calculation:
  // 1. ₹5,000 per month
  const cap1 = 5000 * months;

  // 2. 25% of ATI
  const cap2 = ati * 0.25;

  // 3. Rent paid minus 10% of ATI
  const cap3 = Math.max(0, totalRentPaid - ati * 0.10);

  const minDeduction = Math.min(cap1, cap2, cap3);

  let bindingConstraint: 'STATUTORY_5000_MONTHLY_CAP' | 'TWENTY_FIVE_PERCENT_ATI' | 'RENT_MINUS_10_PERCENT_ATI' =
    'STATUTORY_5000_MONTHLY_CAP';

  if (minDeduction === cap1) {
    bindingConstraint = 'STATUTORY_5000_MONTHLY_CAP';
    notes.push(`Capped by ₹5,000 monthly statutory ceiling (Total ₹${cap1.toLocaleString('en-IN')}).`);
  } else if (minDeduction === cap2) {
    bindingConstraint = 'TWENTY_FIVE_PERCENT_ATI';
    notes.push(`Capped by 25% of Adjusted Total Income (₹${Math.round(cap2).toLocaleString('en-IN')}).`);
  } else {
    bindingConstraint = 'RENT_MINUS_10_PERCENT_ATI';
    notes.push(
      `Capped by Rent Paid minus 10% of ATI (₹${Math.round(cap3).toLocaleString('en-IN')}).`,
    );
  }

  const taxSaved = minDeduction * taxRate;

  return {
    isEligible: true,
    monthlyRentPaid: monthlyRent,
    statutoryCapAt5000PerMonth: cap1,
    twentyFivePercentOfAti: Math.round(cap2),
    rentExcessOver10PercentAti: Math.round(cap3),
    approvedSection80ggDeduction: Math.round(minDeduction),
    bindingFormulaConstraint: bindingConstraint,
    annualTaxSaved: Math.round(taxSaved),
    notes,
  };
}
