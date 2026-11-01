/**
 * Feature 194: Section 194DA Life Insurance Maturity Payout 5% TDS Engine
 * Reference: Section 194DA & Section 10(10D) of Income Tax Act 1961.
 */

export interface Section194daLifeInsuranceInput {
  maturityPayoutAmount: number;
  totalPremiumsPaid: number;
  isExemptUnderSection10_10D: boolean; // Exempt if premium <= 10% sum assured & under ₹5L post-2023 cap
  hasValidPan: boolean;
  hasSubmittedForm15G15H: boolean;
}

export interface Section194daLifeInsuranceResult {
  isTdsApplicable: boolean;
  isSection10_10DExempt: boolean;
  netIncomeComponent: number; // Gross Payout - Total Premiums Paid (TDS basis)
  tdsRate: number; // 5% standard under Section 194DA, 20% penal under 206AA
  tdsAmount: number;
  netMaturityDisbursed: number;
  statutoryThreshold: number; // ₹1,00,000
  regulatoryReason: string;
}

const SECTION_194DA_THRESHOLD = 100000; // ₹1,00,000 threshold

export function calculateSection194daInsuranceTds(
  input: Section194daLifeInsuranceInput
): Section194daLifeInsuranceResult {
  const {
    maturityPayoutAmount,
    totalPremiumsPaid,
    isExemptUnderSection10_10D,
    hasValidPan,
    hasSubmittedForm15G15H,
  } = input;

  // Case 1: Fully exempt under Section 10(10D)
  if (isExemptUnderSection10_10D) {
    return {
      isTdsApplicable: false,
      isSection10_10DExempt: true,
      netIncomeComponent: 0,
      tdsRate: 0,
      tdsAmount: 0,
      netMaturityDisbursed: maturityPayoutAmount,
      statutoryThreshold: SECTION_194DA_THRESHOLD,
      regulatoryReason:
        "Maturity payout satisfies Section 10(10D) conditions. 100% tax-exempt; zero TDS applicable.",
    };
  }

  // Calculate net income portion (Finance Act 2019 amendment: TDS only on income portion)
  const netIncome = Math.max(0, maturityPayoutAmount - totalPremiumsPaid);

  // Case 2: Aggregate payout during FY is less than ₹1,00,000
  if (maturityPayoutAmount < SECTION_194DA_THRESHOLD) {
    return {
      isTdsApplicable: false,
      isSection10_10DExempt: false,
      netIncomeComponent: netIncome,
      tdsRate: 0,
      tdsAmount: 0,
      netMaturityDisbursed: maturityPayoutAmount,
      statutoryThreshold: SECTION_194DA_THRESHOLD,
      regulatoryReason: `Maturity proceeds (₹${maturityPayoutAmount.toLocaleString()}) are below the ₹1,00,000 threshold under Section 194DA. No TDS withheld.`,
    };
  }

  // Case 3: Valid Form 15G / 15H submitted
  if (hasSubmittedForm15G15H && hasValidPan) {
    return {
      isTdsApplicable: false,
      isSection10_10DExempt: false,
      netIncomeComponent: netIncome,
      tdsRate: 0,
      tdsAmount: 0,
      netMaturityDisbursed: maturityPayoutAmount,
      statutoryThreshold: SECTION_194DA_THRESHOLD,
      regulatoryReason:
        "Zero TDS applied under Section 197A via valid Form 15G/15H declaration with PAN.",
    };
  }

  // Case 4: Taxable under Section 194DA
  // 5% TDS on the income component (Gross payout - total premiums)
  const effectiveRate = hasValidPan ? 5 : 20; // 20% penal rate under Section 206AA
  const tdsAmount = Math.round((netIncome * effectiveRate) / 100);

  return {
    isTdsApplicable: true,
    isSection10_10DExempt: false,
    netIncomeComponent: netIncome,
    tdsRate: effectiveRate,
    tdsAmount,
    netMaturityDisbursed: maturityPayoutAmount - tdsAmount,
    statutoryThreshold: SECTION_194DA_THRESHOLD,
    regulatoryReason: hasValidPan
      ? `5% TDS deducted under Section 194DA strictly on the net income component of ₹${netIncome.toLocaleString()} (Gross ₹${maturityPayoutAmount.toLocaleString()} minus Premiums ₹${totalPremiumsPaid.toLocaleString()}).`
      : "Penal 20% TDS deducted under Section 206AA on net income due to missing PAN.",
  };
}
