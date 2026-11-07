/**
 * Feature 266: Section 54F Capital Gain Exemption on Sale of Long-Term Asset Other Than House Property (₹10 Cr Cap)
 * Reference: Section 54F of Income Tax Act 1961, Finance Act 2023 (₹10 Crore statutory cap on new residential investment).
 */

export interface Section54fInput {
  netSaleConsideration: number; // e.g. ₹5,00,00,000 (sale of shares, commercial land, gold)
  longTermCapitalGain: number; // e.g. ₹3,50,00,000
  costOfNewResidentialHouseOrCgasDeposit: number; // e.g. ₹4,00,00,000
  numberOfExistingResidentialHousesOwnedOnDateOfTransfer: number; // Must be <= 1
  buysAnotherHouseWithin1YearOrConstructsWithin3Years: boolean; // Must be false to prevent Section 54F(2) clawback
  taxRegime?: 'OLD_TAX_REGIME' | 'NEW_TAX_REGIME'; // Capital gain exemptions apply in both regimes under Chapter IV-E
}

export interface Section54fResult {
  isEligibleForSection54f: boolean;
  statutoryMaxCapLimit: number; // ₹10,00,00,000 (Budget 2023 cap)
  effectiveNewHouseInvestmentConsidered: number;
  approvedSection54fExemption: number;
  netTaxableLongTermCapitalGain: number;
  proportionateExemptionFormulaPercent: number;
  clawbackWarning: string | null;
  complianceGuidance: string;
}

const SECTION_54F_BUDGET_2023_CAP = 100000000; // ₹10 Crores

export function calculateSection54fExemption(input: Section54fInput): Section54fResult {
  const {
    netSaleConsideration,
    longTermCapitalGain,
    costOfNewResidentialHouseOrCgasDeposit,
    numberOfExistingResidentialHousesOwnedOnDateOfTransfer,
    buysAnotherHouseWithin1YearOrConstructsWithin3Years,
  } = input;

  // Condition 1: Must not own more than 1 residential house on transfer date (other than new house)
  if (numberOfExistingResidentialHousesOwnedOnDateOfTransfer > 1) {
    return {
      isEligibleForSection54f: false,
      statutoryMaxCapLimit: SECTION_54F_BUDGET_2023_CAP,
      effectiveNewHouseInvestmentConsidered: 0,
      approvedSection54fExemption: 0,
      netTaxableLongTermCapitalGain: longTermCapitalGain,
      proportionateExemptionFormulaPercent: 0,
      clawbackWarning: null,
      complianceGuidance:
        'Ineligible under Section 54F Proviso (a)(i): Assessee owns more than one residential house on the date of transfer of the original asset.',
    };
  }

  // Cap new investment at ₹10 Crores (Finance Act 2023 amendment)
  const cappedInvestment = Math.min(
    costOfNewResidentialHouseOrCgasDeposit,
    SECTION_54F_BUDGET_2023_CAP
  );

  // Proportionate exemption formula:
  // If Cost of New House >= Net Consideration: Exemption = Total LTCG
  // If Cost of New House < Net Consideration: Exemption = LTCG * (Cost of New House / Net Consideration)
  let exemption = 0;
  let formulaRatio = 0;

  if (netSaleConsideration > 0) {
    if (cappedInvestment >= netSaleConsideration) {
      exemption = longTermCapitalGain;
      formulaRatio = 100.0;
    } else {
      formulaRatio = Math.round((cappedInvestment / netSaleConsideration) * 10000) / 100;
      exemption = Math.round((longTermCapitalGain * cappedInvestment) / netSaleConsideration);
    }
  }

  const netTaxableLtcg = Math.max(0, longTermCapitalGain - exemption);

  let clawback: string | null = null;
  if (buysAnotherHouseWithin1YearOrConstructsWithin3Years) {
    clawback =
      'Section 54F(2) Clawback Triggered: Assessee purchased another residential house within 1 year or constructed another within 3 years. The entire capital gain exempted becomes taxable as LTCG in the year of new acquisition.';
  }

  return {
    isEligibleForSection54f: true,
    statutoryMaxCapLimit: SECTION_54F_BUDGET_2023_CAP,
    effectiveNewHouseInvestmentConsidered: cappedInvestment,
    approvedSection54fExemption: exemption,
    netTaxableLongTermCapitalGain: netTaxableLtcg,
    proportionateExemptionFormulaPercent: formulaRatio,
    clawbackWarning: clawback,
    complianceGuidance: `Section 54F Approved: ₹${exemption.toLocaleString()} exempted (${formulaRatio}% of net consideration invested, capped at ₹10 Cr). Net taxable LTCG: ₹${netTaxableLtcg.toLocaleString()}. Unutilized funds must be deposited into Capital Gains Account Scheme (CGAS) before ITR filing due date.`,
  };
}

