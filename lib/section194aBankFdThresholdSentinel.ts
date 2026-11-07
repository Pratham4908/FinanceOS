/**
 * Feature 270: Section 194A Bank Fixed Deposit ₹40,000 / ₹50,000 Senior Citizen TDS Threshold & Form 15G/15H Sentinel
 * Reference: Section 194A(3)(i), Section 197A(1A) & (1C), Section 80TTB of Income Tax Act 1961.
 */

export interface Section194aFdInput {
  annualFdInterestAccruedInBank: number; // e.g. ₹48,000 (across all branches)
  isSeniorCitizen: boolean; // Age 60+
  hasValidPan: boolean;
  totalAnnualTaxableIncomeFromAllSources: number; // For 15G/15H eligibility
  isSubmittedForm15GOr15H: boolean;
}

export interface Section194aFdResult {
  isTdsApplicable: boolean;
  statutoryThreshold: number; // ₹40,000 for non-seniors; ₹50,000 for seniors
  tdsRatePercent: number; // 10% standard; 20% if no PAN; 0% if 15G/H valid
  tdsAmountToDeduct: number;
  netInterestPayout: number;
  isEligibleToSubmitForm15G: boolean;
  isEligibleToSubmitForm15H: boolean;
  form15StatusNotes: string;
  complianceGuidance: string;
}

const NON_SENIOR_THRESHOLD = 40000; // ₹40,000
const SENIOR_THRESHOLD = 50000; // ₹50,000
const BASIC_EXEMPTION_LIMIT = 300000; // ₹3,00,000 (New Regime baseline)

export function evaluateSection194aBankFdTds(input: Section194aFdInput): Section194aFdResult {
  const {
    annualFdInterestAccruedInBank,
    isSeniorCitizen,
    hasValidPan,
    totalAnnualTaxableIncomeFromAllSources,
    isSubmittedForm15GOr15H,
  } = input;

  const threshold = isSeniorCitizen ? SENIOR_THRESHOLD : NON_SENIOR_THRESHOLD;
  const exceedsThreshold = annualFdInterestAccruedInBank > threshold;

  // Form 15G eligibility: Non-senior, total interest <= basic exemption limit AND total tax is nil
  const eligible15G =
    !isSeniorCitizen &&
    hasValidPan &&
    annualFdInterestAccruedInBank <= BASIC_EXEMPTION_LIMIT &&
    totalAnnualTaxableIncomeFromAllSources <= 700000; // Under rebate 87A

  // Form 15H eligibility: Senior citizen, total tax liability is nil (interest CAN exceed basic exemption)
  const eligible15H =
    isSeniorCitizen &&
    hasValidPan &&
    totalAnnualTaxableIncomeFromAllSources <= 700000;

  let formStatus = '';
  let formValid = false;

  if (isSeniorCitizen) {
    if (eligible15H && isSubmittedForm15GOr15H) {
      formValid = true;
      formStatus = 'Form 15H Active: Net tax liability is NIL. Bank instructed not to deduct TDS.';
    } else if (eligible15H) {
      formStatus = 'Eligible for Form 15H: Submit Form 15H at bank branch to prevent 10% TDS deduction.';
    } else {
      formStatus = 'Ineligible for Form 15H: Total income triggers positive tax liability.';
    }
  } else {
    if (eligible15G && isSubmittedForm15GOr15H) {
      formValid = true;
      formStatus = 'Form 15G Active: Bank instructed not to deduct TDS under Section 197A(1A).';
    } else if (eligible15G) {
      formStatus = 'Eligible for Form 15G: Submit Form 15G to prevent TDS on bank interest.';
    } else {
      formStatus = 'Ineligible for Form 15G: Interest exceeds basic exemption limit or taxable income > ₹7L.';
    }
  }

  let rate = 0;
  let tdsAmount = 0;

  if (exceedsThreshold && !formValid) {
    rate = hasValidPan ? 10.0 : 20.0;
    tdsAmount = Math.round((annualFdInterestAccruedInBank * rate) / 100);
  }

  const netInterest = annualFdInterestAccruedInBank - tdsAmount;

  return {
    isTdsApplicable: exceedsThreshold && !formValid,
    statutoryThreshold: threshold,
    tdsRatePercent: rate,
    tdsAmountToDeduct: tdsAmount,
    netInterestPayout: netInterest,
    isEligibleToSubmitForm15G: eligible15G,
    isEligibleToSubmitForm15H: eligible15H,
    form15StatusNotes: formStatus,
    complianceGuidance:
      exceedsThreshold && !formValid
        ? `Section 194A TDS Triggered: Annual FD interest of ₹${annualFdInterestAccruedInBank.toLocaleString()} exceeds statutory ₹${threshold.toLocaleString()} cap (${isSeniorCitizen ? 'Senior' : 'Non-Senior'}). Bank deducts ₹${tdsAmount.toLocaleString()} (${rate}%).`
        : formValid
        ? `Zero TDS: Valid ${isSeniorCitizen ? 'Form 15H' : 'Form 15G'} filed with bank. Full ₹${annualFdInterestAccruedInBank.toLocaleString()} credited.`
        : `Safe Harbor: Annual FD interest of ₹${annualFdInterestAccruedInBank.toLocaleString()} is within the statutory ₹${threshold.toLocaleString()} ceiling. Zero TDS withheld.`,
  };
}

