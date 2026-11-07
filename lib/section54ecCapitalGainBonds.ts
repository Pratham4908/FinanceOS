/**
 * Feature 226: Section 54EC Capital Gain Bonds (NHAI / REC / PFC / IRFC) ₹50 Lakhs Investment Cap & 5-Year Lock-in Window Sentinel
 * Reference: Section 54EC of Income Tax Act 1961, Finance Act 2018 amendment (5-year lock-in).
 */

export interface Section54ecInput {
  longTermCapitalGainFromLandOrBuilding: number;
  dateOfAssetTransferIso: string; // "YYYY-MM-DD"
  dateOfBondInvestmentIso: string; // "YYYY-MM-DD"
  bondInvestmentAmount: number;
  prior54ecInvestmentsInSameOrNextFy?: number; // Statutory ceiling of ₹50L across current & subsequent FY
  isLoanOrAdvanceTakenAgainstBonds: boolean; // Section 54EC(2) violation trigger
  yearsHeldSinceBondInvestment: number;
}

export interface Section54ecResult {
  isEligibleForExemption: boolean;
  daysBetweenTransferAndInvestment: number;
  isWithinSixMonthsWindow: boolean;
  statutoryMaxCap: number; // ₹50 Lakhs
  exemptCapitalGainAmount: number;
  remainingTaxableLtcg: number;
  isViolationTriggered: boolean;
  revokedExemptionDeemedLtcgIncome: number;
  taxSavedEstimateAt12_5Pct: number; // Post Budget 2024 LTCG rate
  statutoryGuidance: string;
}

const SECTION_54EC_MAX_CAP = 5000000; // ₹50 Lakhs statutory cap across current & next FY

export function calculateSection54ecExemption(input: Section54ecInput): Section54ecResult {
  const {
    longTermCapitalGainFromLandOrBuilding,
    dateOfAssetTransferIso,
    dateOfBondInvestmentIso,
    bondInvestmentAmount,
    prior54ecInvestmentsInSameOrNextFy = 0,
    isLoanOrAdvanceTakenAgainstBonds,
    yearsHeldSinceBondInvestment,
  } = input;

  const transferDate = new Date(dateOfAssetTransferIso);
  const investDate = new Date(dateOfBondInvestmentIso);
  const diffTime = investDate.getTime() - transferDate.getTime();
  const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

  // Must invest within 6 months (approx 180 to 183 days depending on months)
  // Strict statutory interpretation: exactly 6 months from transfer date
  const maxAllowedDate = new Date(transferDate);
  maxAllowedDate.setMonth(maxAllowedDate.getMonth() + 6);
  const isWithin6Months = investDate <= maxAllowedDate && diffDays >= 0;

  const remainingAvailableCap = Math.max(0, SECTION_54EC_MAX_CAP - prior54ecInvestmentsInSameOrNextFy);
  const eligibleInvestment = Math.min(bondInvestmentAmount, remainingAvailableCap);

  const isEligible = isWithin6Months && eligibleInvestment > 0;
  const exemptGain = isEligible
    ? Math.min(longTermCapitalGainFromLandOrBuilding, eligibleInvestment)
    : 0;
  const remainingTaxable = Math.max(0, longTermCapitalGainFromLandOrBuilding - exemptGain);

  // Section 54EC(2): If transferred, converted into money, or loan/advance taken against bonds before 5 years:
  // The amount of capital gains exempted shall be deemed to be LTCG of the year in which violation occurs!
  const isViolation = (isLoanOrAdvanceTakenAgainstBonds || yearsHeldSinceBondInvestment < 5) &&
    isLoanOrAdvanceTakenAgainstBonds;
  const revokedIncome = isViolation ? exemptGain : 0;

  const taxSaved = Math.round(exemptGain * 0.125); // 12.5% LTCG under Section 112 post-Budget 2024

  let guidance = "";
  if (isViolation) {
    guidance = `CRITICAL VIOLATION UNDER SEC 54EC(2): Loan or pledge taken against capital gain bonds before 5-year lock-in! Exempted LTCG of ₹${exemptGain.toLocaleString()} is deemed as taxable long-term capital gain in current year!`;
  } else if (!isWithin6Months) {
    guidance = `Statutory deadline missed: Investment made on day ${diffDays} (> 6 months from transfer date). Exemption denied under Section 54EC.`;
  } else if (bondInvestmentAmount > remainingAvailableCap) {
    guidance = `Section 54EC investment capped at statutory ₹50 Lakh limit across the FY of transfer and subsequent FY (Proviso to Sec 54EC(1)). ₹${(bondInvestmentAmount - remainingAvailableCap).toLocaleString()} excess disallowed.`;
  } else {
    guidance = `Full Section 54EC exemption verified. ₹${exemptGain.toLocaleString()} shielded from LTCG tax with mandatory 5-year lock-in in sovereign bonds (NHAI/REC/PFC/IRFC).`;
  }

  return {
    isEligibleForExemption: isEligible && !isViolation,
    daysBetweenTransferAndInvestment: diffDays,
    isWithinSixMonthsWindow: isWithin6Months,
    statutoryMaxCap: SECTION_54EC_MAX_CAP,
    exemptCapitalGainAmount: isViolation ? 0 : exemptGain,
    remainingTaxableLtcg: remainingTaxable + revokedIncome,
    isViolationTriggered: isViolation,
    revokedExemptionDeemedLtcgIncome: revokedIncome,
    taxSavedEstimateAt12_5Pct: isViolation ? 0 : taxSaved,
    statutoryGuidance: guidance,
  };
}

