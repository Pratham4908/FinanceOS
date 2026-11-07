/**
 * Feature 248: Post Office Senior Citizen Savings Scheme (SCSS) ₹50,000 TDS Floor Sentinel (Section 194A)
 * Reference: Section 194A(3)(i), Section 197A(1C) (Form 15H), Section 206AA of Income Tax Act 1961.
 */

export interface ScssTdsInput {
  seniorCitizenAgeYears: number; // 60+
  annualScssDepositAmount: number; // Max ₹30 Lakhs
  interestRatePercent?: number; // 8.2% p.a.
  otherPostOfficeDepositInterestInFy?: number; // POTD, TD
  hasSubmittedForm15h: boolean;
  hasValidPan: boolean;
}

export interface ScssTdsResult {
  isTdsApplicable: boolean;
  statutoryTdsExemptionThreshold: number; // ₹50,000 for Senior Citizens under Sec 194A(3)(i)
  totalAnnualInterestEarned: number;
  excessInterestBeyondThreshold: number;
  tdsRatePercent: number; // 0% if Form 15H, 10% with PAN, 20% without PAN
  totalTdsDeductibleAmount: number;
  netAnnualInterestPayoutReceived: number;
  quarterlyNetPayout: number;
  isForm15hEffective: boolean;
  statutoryComplianceAdvisory: string;
}

const SENIOR_CITIZEN_TDS_THRESHOLD = 50000; // ₹50k

export function calculateScssSection194aTds(input: ScssTdsInput): ScssTdsResult {
  const {
    seniorCitizenAgeYears,
    annualScssDepositAmount,
    interestRatePercent = 8.2,
    otherPostOfficeDepositInterestInFy = 0,
    hasSubmittedForm15h,
    hasValidPan,
  } = input;

  const scssAnnualInterest = Math.round(
    annualScssDepositAmount * (interestRatePercent / 100)
  );
  const totalInterest = scssAnnualInterest + otherPostOfficeDepositInterestInFy;

  const isCrossed = totalInterest > SENIOR_CITIZEN_TDS_THRESHOLD;
  const isSenior = seniorCitizenAgeYears >= 60;

  if (!isCrossed) {
    return {
      isTdsApplicable: false,
      statutoryTdsExemptionThreshold: SENIOR_CITIZEN_TDS_THRESHOLD,
      totalAnnualInterestEarned: totalInterest,
      excessInterestBeyondThreshold: 0,
      tdsRatePercent: 0,
      totalTdsDeductibleAmount: 0,
      netAnnualInterestPayoutReceived: totalInterest,
      quarterlyNetPayout: Math.round(totalInterest / 4),
      isForm15hEffective: false,
      statutoryComplianceAdvisory: `Annual deposit interest (₹${totalInterest.toLocaleString()}) does not exceed the senior citizen statutory threshold of ₹50,000 under Section 194A(3)(i). No TDS withheld.`,
    };
  }

  // If crossed, check Form 15H
  if (hasSubmittedForm15h && isSenior) {
    return {
      isTdsApplicable: false,
      statutoryTdsExemptionThreshold: SENIOR_CITIZEN_TDS_THRESHOLD,
      totalAnnualInterestEarned: totalInterest,
      excessInterestBeyondThreshold: totalInterest - SENIOR_CITIZEN_TDS_THRESHOLD,
      tdsRatePercent: 0,
      totalTdsDeductibleAmount: 0,
      netAnnualInterestPayoutReceived: totalInterest,
      quarterlyNetPayout: Math.round(totalInterest / 4),
      isForm15hEffective: true,
      statutoryComplianceAdvisory: `Form 15H Validated: Although interest (₹${totalInterest.toLocaleString()}) exceeds the ₹50,000 floor, Form 15H self-declaration legally prevents Post Office from deducting TDS. Entire quarterly interest credited intact.`,
    };
  }

  // TDS applies on ENTIRE interest (not just excess) once threshold is crossed!
  const rate = hasValidPan ? 10.0 : 20.0;
  const tdsAmount = Math.round((totalInterest * rate) / 100);
  const netTotal = totalInterest - tdsAmount;

  return {
    isTdsApplicable: true,
    statutoryTdsExemptionThreshold: SENIOR_CITIZEN_TDS_THRESHOLD,
    totalAnnualInterestEarned: totalInterest,
    excessInterestBeyondThreshold: totalInterest - SENIOR_CITIZEN_TDS_THRESHOLD,
    tdsRatePercent: rate,
    totalTdsDeductibleAmount: tdsAmount,
    netAnnualInterestPayoutReceived: netTotal,
    quarterlyNetPayout: Math.round(netTotal / 4),
    isForm15hEffective: false,
    statutoryComplianceAdvisory: hasValidPan
      ? `Section 194A TDS Active: Annual interest of ₹${totalInterest.toLocaleString()} exceeds ₹50k senior citizen threshold. 10% TDS (₹${tdsAmount.toLocaleString()}) withheld at source. Submit Form 15H if taxable income is below basic exemption limit.`
      : `Penal 20% TDS (₹${tdsAmount.toLocaleString()}) withheld under Section 206AA due to missing PAN.`,
  };
}

