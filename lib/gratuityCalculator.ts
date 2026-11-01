export interface GratuityInput {
  monthlyBasicPlusDa: number;
  completedYears: number;
  extraMonths?: number; // 0 to 11
  isCoveredUnderGratuityAct?: boolean; // defaults to true
}

export interface GratuityReport {
  monthlyBasicPlusDa: number;
  tenureYearsRaw: number;
  effectiveServiceYears: number; // rounded up if extraMonths >= 6
  isEligibleForGratuity: boolean; // >= 5 years
  totalGratuityPayable: number;
  taxExemptGratuityLimit: number; // ₹20,00,000 statutory limit under Sec 10(10)
  taxFreeGratuityAmount: number;
  taxableGratuityAmount: number;
  formulaDescription: string;
}

export const STATUTORY_TAX_FREE_GRATUITY_CAP = 2000000; // ₹20 Lakhs

/**
 * Calculates Gratuity Benefit under the Payment of Gratuity Act, 1972.
 * Formula: (15 * Last Basic * Tenure) / 26
 */
export function calculateGratuity(input: GratuityInput): GratuityReport {
  const basic = Math.max(0, input.monthlyBasicPlusDa);
  const years = Math.max(0, input.completedYears);
  const months = Math.max(0, Math.min(11, input.extraMonths || 0));
  const isCovered = input.isCoveredUnderGratuityAct !== false;

  // Rounding: If tenure exceeds 6 months in the final year, it is rounded up to 1 full year
  const effectiveYears = months >= 6 ? years + 1 : years;
  const isEligible = effectiveYears >= 5;

  let totalGratuity = 0;
  if (isEligible && basic > 0) {
    if (isCovered) {
      // 15 days wages based on 26 working days
      totalGratuity = Math.round((15 * basic * effectiveYears) / 26);
    } else {
      // For establishments not covered: 15 days based on 30 calendar days
      totalGratuity = Math.round((15 * basic * effectiveYears) / 30);
    }
  }

  const taxFreeAmount = Math.min(totalGratuity, STATUTORY_TAX_FREE_GRATUITY_CAP);
  const taxableAmount = Math.max(0, totalGratuity - STATUTORY_TAX_FREE_GRATUITY_CAP);

  return {
    monthlyBasicPlusDa: basic,
    tenureYearsRaw: Number((years + months / 12).toFixed(1)),
    effectiveServiceYears: effectiveYears,
    isEligibleForGratuity: isEligible,
    totalGratuityPayable: totalGratuity,
    taxExemptGratuityLimit: STATUTORY_TAX_FREE_GRATUITY_CAP,
    taxFreeGratuityAmount: taxFreeAmount,
    taxableGratuityAmount: taxableAmount,
    formulaDescription: isCovered
      ? `(15 × ₹${basic.toLocaleString("en-IN")} × ${effectiveYears} yrs) ÷ 26 days`
      : `(15 × ₹${basic.toLocaleString("en-IN")} × ${effectiveYears} yrs) ÷ 30 days`,
  };
}

