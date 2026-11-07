/**
 * Feature 241: Section 194N Cash Withdrawal TDS Sentinel (₹20 Lakhs / ₹1 Crore Thresholds)
 * Reference: Section 194N of Income Tax Act 1961, CBDT Circular No. 14/2020.
 */

export interface Section194nInput {
  hasFiledItrInAnyOfPrecedingThreeAys: boolean; // True = regular filer; False = non-filer
  aggregatePriorCashWithdrawalsInFy: number;
  currentCashWithdrawalAmount: number;
  isExemptEntity: boolean; // Govt, bank, ATM operator, etc.
}

export interface Section194nResult {
  isTdsApplicable: boolean;
  filerCategory: "REGULAR_ITR_FILER" | "NON_FILER_PENAL_TIER";
  statutoryThreshold: number; // ₹1 Crore for regular; ₹20 Lakhs for non-filer
  totalFyWithdrawalsIncludingCurrent: number;
  taxableCashPortionAt2Pct: number;
  taxableCashPortionAt5Pct: number;
  tdsDeductedAt2Pct: number;
  tdsDeductedAt5Pct: number;
  totalTdsAmountWithheld: number;
  netCashHandedOverToCustomer: number;
  statutoryNotice: string;
}

const ONE_CRORE = 10000000;
const TWENTY_LAKHS = 2000000;

export function calculateSection194nCashWithdrawalTds(
  input: Section194nInput
): Section194nResult {
  const {
    hasFiledItrInAnyOfPrecedingThreeAys,
    aggregatePriorCashWithdrawalsInFy,
    currentCashWithdrawalAmount,
    isExemptEntity,
  } = input;

  const totalCumulative = aggregatePriorCashWithdrawalsInFy + currentCashWithdrawalAmount;

  if (isExemptEntity) {
    return {
      isTdsApplicable: false,
      filerCategory: "REGULAR_ITR_FILER",
      statutoryThreshold: ONE_CRORE,
      totalFyWithdrawalsIncludingCurrent: totalCumulative,
      taxableCashPortionAt2Pct: 0,
      taxableCashPortionAt5Pct: 0,
      tdsDeductedAt2Pct: 0,
      tdsDeductedAt5Pct: 0,
      totalTdsAmountWithheld: 0,
      netCashHandedOverToCustomer: currentCashWithdrawalAmount,
      statutoryNotice:
        "Exempt Entity: Government bodies, banking correspondents, and authorized ATM operators are exempt from Section 194N TDS.",
    };
  }

  if (hasFiledItrInAnyOfPrecedingThreeAys) {
    // Regular Filer: 2% on cash withdrawals exceeding ₹1 Crore
    if (totalCumulative <= ONE_CRORE) {
      return {
        isTdsApplicable: false,
        filerCategory: "REGULAR_ITR_FILER",
        statutoryThreshold: ONE_CRORE,
        totalFyWithdrawalsIncludingCurrent: totalCumulative,
        taxableCashPortionAt2Pct: 0,
        taxableCashPortionAt5Pct: 0,
        tdsDeductedAt2Pct: 0,
        tdsDeductedAt5Pct: 0,
        totalTdsAmountWithheld: 0,
        netCashHandedOverToCustomer: currentCashWithdrawalAmount,
        statutoryNotice: `Cumulative cash withdrawals in FY (₹${totalCumulative.toLocaleString()}) are within the ₹1 Crore threshold for regular ITR filers. No TDS under Section 194N.`,
      };
    }

    // Amount of current withdrawal that is beyond ₹1 Crore
    let taxable = 0;
    if (aggregatePriorCashWithdrawalsInFy >= ONE_CRORE) {
      taxable = currentCashWithdrawalAmount;
    } else {
      taxable = totalCumulative - ONE_CRORE;
    }

    const tds2 = Math.round(taxable * 0.02);

    return {
      isTdsApplicable: true,
      filerCategory: "REGULAR_ITR_FILER",
      statutoryThreshold: ONE_CRORE,
      totalFyWithdrawalsIncludingCurrent: totalCumulative,
      taxableCashPortionAt2Pct: taxable,
      taxableCashPortionAt5Pct: 0,
      tdsDeductedAt2Pct: tds2,
      tdsDeductedAt5Pct: 0,
      totalTdsAmountWithheld: tds2,
      netCashHandedOverToCustomer: currentCashWithdrawalAmount - tds2,
      statutoryNotice: `Regular ITR Filer: 2% TDS (₹${tds2.toLocaleString()}) deducted under Section 194N on cash withdrawal of ₹${taxable.toLocaleString()} exceeding the statutory ₹1 Crore threshold.`,
    };
  } else {
    // Non-Filer:
    // 2% between ₹20 Lakhs and ₹1 Crore
    // 5% exceeding ₹1 Crore
    if (totalCumulative <= TWENTY_LAKHS) {
      return {
        isTdsApplicable: false,
        filerCategory: "NON_FILER_PENAL_TIER",
        statutoryThreshold: TWENTY_LAKHS,
        totalFyWithdrawalsIncludingCurrent: totalCumulative,
        taxableCashPortionAt2Pct: 0,
        taxableCashPortionAt5Pct: 0,
        tdsDeductedAt2Pct: 0,
        tdsDeductedAt5Pct: 0,
        totalTdsAmountWithheld: 0,
        netCashHandedOverToCustomer: currentCashWithdrawalAmount,
        statutoryNotice: `Cumulative cash withdrawals in FY (₹${totalCumulative.toLocaleString()}) are within the lowered ₹20 Lakh threshold for non-filers.`,
      };
    }

    // Portions calculation:
    // How much of current withdrawal falls in (20L to 1Cr] and how much in (> 1Cr)
    const prior = aggregatePriorCashWithdrawalsInFy;
    const curr = currentCashWithdrawalAmount;

    let partAt2 = 0;
    let partAt5 = 0;

    // Range 20L to 1Cr:
    const tier1Start = TWENTY_LAKHS;
    const tier1End = ONE_CRORE;

    const overlapTier1Start = Math.max(prior, tier1Start);
    const overlapTier1End = Math.min(totalCumulative, tier1End);
    if (overlapTier1End > overlapTier1Start) {
      partAt2 = overlapTier1End - overlapTier1Start;
    }

    // Range > 1Cr:
    const overlapTier2Start = Math.max(prior, ONE_CRORE);
    const overlapTier2End = totalCumulative;
    if (overlapTier2End > overlapTier2Start) {
      partAt5 = overlapTier2End - overlapTier2Start;
    }

    const tds2 = Math.round(partAt2 * 0.02);
    const tds5 = Math.round(partAt5 * 0.05);
    const totalTds = tds2 + tds5;

    return {
      isTdsApplicable: true,
      filerCategory: "NON_FILER_PENAL_TIER",
      statutoryThreshold: TWENTY_LAKHS,
      totalFyWithdrawalsIncludingCurrent: totalCumulative,
      taxableCashPortionAt2Pct: partAt2,
      taxableCashPortionAt5Pct: partAt5,
      tdsDeductedAt2Pct: tds2,
      tdsDeductedAt5Pct: tds5,
      totalTdsAmountWithheld: totalTds,
      netCashHandedOverToCustomer: currentCashWithdrawalAmount - totalTds,
      statutoryNotice: `Non-Filer Penal TDS Active: Taxpayer failed to file ITRs for preceding 3 years. Lower ₹20 Lakhs threshold triggered! 2% TDS (₹${tds2.toLocaleString()}) on ₹20L-₹1Cr tier and 5% TDS (₹${tds5.toLocaleString()}) on >₹1Cr tier. Total TDS: ₹${totalTds.toLocaleString()}.`,
    };
  }
}

