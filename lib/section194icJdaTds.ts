/**
 * Feature 230: Section 194-IC Joint Development Agreement (JDA) 10% TDS Sentinel
 * Reference: Section 194-IC & Section 45(5A) of Income Tax Act 1961.
 */

export interface Section194icInput {
  developerName: string;
  landownerName: string;
  totalMonetaryConsiderationPaid: number; // In cheque/bank transfer (consideration in kind is excluded)
  landownerHasValidPan: boolean;
  totalEstimatedMarketValueOfBuiltUpShareInKind: number; // Not subject to 194-IC
}

export interface Section194icResult {
  isTdsApplicable: boolean;
  monetaryConsiderationSubjectToTds: number;
  inKindConsiderationExemptFromTds: number;
  tdsRatePercent: number; // 10% standard, 20% if no PAN
  tdsAmountWithheld: number;
  netMonetaryPayoutToLandowner: number;
  statutoryThreshold: number; // ₹0 (No minimum threshold under 194-IC)
  timingOfDeduction: "Earlier of Credit or Payment";
  statutoryComplianceAdvisory: string;
}

export function calculateSection194icJdaTds(input: Section194icInput): Section194icResult {
  const {
    developerName,
    landownerName,
    totalMonetaryConsiderationPaid,
    landownerHasValidPan,
    totalEstimatedMarketValueOfBuiltUpShareInKind,
  } = input;

  const isApplicable = totalMonetaryConsiderationPaid > 0;
  const rate = !isApplicable ? 0 : landownerHasValidPan ? 10.0 : 20.0;
  const tdsAmount = isApplicable
    ? Math.round((totalMonetaryConsiderationPaid * rate) / 100)
    : 0;

  return {
    isTdsApplicable: isApplicable,
    monetaryConsiderationSubjectToTds: totalMonetaryConsiderationPaid,
    inKindConsiderationExemptFromTds: totalEstimatedMarketValueOfBuiltUpShareInKind,
    tdsRatePercent: rate,
    tdsAmountWithheld: tdsAmount,
    netMonetaryPayoutToLandowner: totalMonetaryConsiderationPaid - tdsAmount,
    statutoryThreshold: 0,
    timingOfDeduction: "Earlier of Credit or Payment",
    statutoryComplianceAdvisory: isApplicable
      ? landownerHasValidPan
        ? `Section 194-IC 10% TDS (₹${tdsAmount.toLocaleString()}) deducted on monetary consideration of ₹${totalMonetaryConsiderationPaid.toLocaleString()} paid by developer ${developerName} to ${landownerName}. In-kind built-up area share (₹${totalEstimatedMarketValueOfBuiltUpShareInKind.toLocaleString()}) is exempt from TDS under Section 194-IC, with capital gains deferred until Certificate of Completion (CC) under Section 45(5A).`
        : `Penal 20% TDS (₹${tdsAmount.toLocaleString()}) withheld under Section 206AA due to missing landowner PAN.`
      : "No monetary consideration paid in this JDA transaction. Built-up area in-kind consideration carries zero Section 194-IC TDS.",
  };
}

