/**
 * Feature 310: Section 194K Mutual Fund Dividend TDS & ₹5,000 Annual Threshold Sentinel
 * 
 * Statutory Income Tax Act Provisions:
 * - Inserted by Finance Act 2020 w.e.f. 1st April 2020 (following abolition of Dividend Distribution Tax).
 * - Governs TDS on payment of income in respect of units of a mutual fund specified under Section 10(23D)
 *   or from the specified company to a resident.
 * - Rate of TDS: 10% (Section 194K).
 * - Exemption Threshold under Section 194K First Proviso (a):
 *   - No tax shall be deducted if the aggregate amount of such income credited or paid or likely to be credited
 *     or paid during the financial year does not exceed ₹5,000 per Mutual Fund / AMC.
 * - Crucial Carve-out under Section 194K Second Proviso:
 *   - "Provided further that the provisions of this section shall not apply to that part of income
 *     which is in the nature of capital gains."
 *   - Capital gains on redemption of mutual fund units (equity or debt) are completely EXCLUDED from Section 194K!
 * - Form 15G / 15H Waiver:
 *   - An investor can submit Form 15G (below age 60) or Form 15H (senior citizens) to the AMC / Registrar
 *     (CAMS / KFintech) to receive dividends with 0% TDS if their estimated total tax liability is NIL.
 * - Section 206AA Penal Rate: Flat 20% if valid PAN is not furnished.
 */

export interface Section194kInput {
  mutualFundAmcName: string;
  dividendAmountToCredit: number;
  priorDividendsPaidBySameAmcInFy: number;
  isCapitalGainsRedemption: boolean; // Must be false for 194K
  hasSubmittedForm15Gor15H: boolean;
  hasValidPan: boolean;
}

export interface Section194kResult {
  isTdsApplicable: boolean;
  amcName: string;
  dividendAmount: number;
  cumulativeDividendsFromAmcInFy: number;
  statutoryThreshold: number;
  tdsRatePercent: number;
  tdsAmount: number;
  netDividendPayable: number;
  isExemptCapitalGains: boolean;
  isForm15G15HWaiverApplied: boolean;
  isPenalRateUnder206AA: boolean;
  legalAnalysis: string[];
}

export const SEC_194K_STATUTORY_THRESHOLD = 5000; // ₹5,000 per AMC per FY
export const SEC_194K_STANDARD_RATE = 10.0; // 10%

export function evaluateSection194kDividendTds(input: Section194kInput): Section194kResult {
  const {
    mutualFundAmcName,
    dividendAmountToCredit,
    priorDividendsPaidBySameAmcInFy,
    isCapitalGainsRedemption,
    hasSubmittedForm15Gor15H,
    hasValidPan,
  } = input;

  const legalAnalysis: string[] = [];
  const cumulativeDividends = priorDividendsPaidBySameAmcInFy + dividendAmountToCredit;

  // Carve-out: Capital gains redemption
  if (isCapitalGainsRedemption) {
    return {
      isTdsApplicable: false,
      amcName: mutualFundAmcName,
      dividendAmount: dividendAmountToCredit,
      cumulativeDividendsFromAmcInFy: cumulativeDividends,
      statutoryThreshold: SEC_194K_STATUTORY_THRESHOLD,
      tdsRatePercent: 0,
      tdsAmount: 0,
      netDividendPayable: dividendAmountToCredit,
      isExemptCapitalGains: true,
      isForm15G15HWaiverApplied: false,
      isPenalRateUnder206AA: false,
      legalAnalysis: [
        "Second Proviso to Section 194K: Income in the nature of capital gains on unit redemption is expressly exempt from Section 194K TDS.",
      ],
    };
  }

  // Check Form 15G / 15H
  if (hasSubmittedForm15Gor15H && hasValidPan) {
    return {
      isTdsApplicable: false,
      amcName: mutualFundAmcName,
      dividendAmount: dividendAmountToCredit,
      cumulativeDividendsFromAmcInFy: cumulativeDividends,
      statutoryThreshold: SEC_194K_STATUTORY_THRESHOLD,
      tdsRatePercent: 0,
      tdsAmount: 0,
      netDividendPayable: dividendAmountToCredit,
      isExemptCapitalGains: false,
      isForm15G15HWaiverApplied: true,
      isPenalRateUnder206AA: false,
      legalAnalysis: [
        "Form 15G/15H accepted: Valid declaration on record. 0% NIL TDS withholding applied by AMC.",
      ],
    };
  }

  // Check PAN
  if (!hasValidPan) {
    const penalRate = 20.0;
    const tdsAmount = Math.round((dividendAmountToCredit * penalRate) / 100);
    return {
      isTdsApplicable: true,
      amcName: mutualFundAmcName,
      dividendAmount: dividendAmountToCredit,
      cumulativeDividendsFromAmcInFy: cumulativeDividends,
      statutoryThreshold: SEC_194K_STATUTORY_THRESHOLD,
      tdsRatePercent: penalRate,
      tdsAmount,
      netDividendPayable: dividendAmountToCredit - tdsAmount,
      isExemptCapitalGains: false,
      isForm15G15HWaiverApplied: false,
      isPenalRateUnder206AA: true,
      legalAnalysis: [
        "Section 206AA penal rate of 20% enforced due to missing or invalid investor PAN.",
      ],
    };
  }

  // Check threshold <= ₹5,000
  if (cumulativeDividends <= SEC_194K_STATUTORY_THRESHOLD) {
    return {
      isTdsApplicable: false,
      amcName: mutualFundAmcName,
      dividendAmount: dividendAmountToCredit,
      cumulativeDividendsFromAmcInFy: cumulativeDividends,
      statutoryThreshold: SEC_194K_STATUTORY_THRESHOLD,
      tdsRatePercent: 0,
      tdsAmount: 0,
      netDividendPayable: dividendAmountToCredit,
      isExemptCapitalGains: false,
      isForm15G15HWaiverApplied: false,
      isPenalRateUnder206AA: false,
      legalAnalysis: [
        `First Proviso to Section 194K: Cumulative annual dividend of ₹${cumulativeDividends.toLocaleString(
          "en-IN"
        )} is within the ₹5,000 statutory exemption threshold. No TDS required.`,
      ],
    };
  }

  // Standard 10% TDS
  const rate = SEC_194K_STANDARD_RATE;
  const tdsAmount = Math.round((dividendAmountToCredit * rate) / 100);

  legalAnalysis.push(
    `Cumulative FY dividend (₹${cumulativeDividends.toLocaleString("en-IN")}) from ${mutualFundAmcName} exceeds ₹5,000 threshold.`
  );
  legalAnalysis.push(`Deduct 10% TDS (₹${tdsAmount.toLocaleString("en-IN")}) under Section 194K.`);
  legalAnalysis.push("AMC will reflect TDS in Form 26AS / AIS under Section 194K with Form 16A.");

  return {
    isTdsApplicable: true,
    amcName: mutualFundAmcName,
    dividendAmount: dividendAmountToCredit,
    cumulativeDividendsFromAmcInFy: cumulativeDividends,
    statutoryThreshold: SEC_194K_STATUTORY_THRESHOLD,
    tdsRatePercent: rate,
    tdsAmount,
    netDividendPayable: dividendAmountToCredit - tdsAmount,
    isExemptCapitalGains: false,
    isForm15G15HWaiverApplied: false,
    isPenalRateUnder206AA: false,
    legalAnalysis,
  };
}

