/**
 * Feature 301: Senior Citizen Savings Scheme (SCSS) TDS Waiver - Form 15H & Rule 29C Validation Engine
 * 
 * Statutory Income Tax Act Provisions:
 * - Section 194A TDS on Senior Citizens:
 *   - The TDS deduction threshold on interest paid by banks / post offices to senior citizens is ₹50,000.
 *   - SCSS pays 8.2% p.a. quarterly. A maximum ₹30 Lakhs deposit generates ₹2,46,000 in interest per year,
 *     which easily exceeds the ₹50,000 threshold and triggers 10% TDS (or 20% if no PAN).
 * - Form 15H Provisions under Section 197A(1C):
 *   - Form 15H is a statutory self-declaration for senior citizens to receive interest without TDS.
 *   - Key Conditions for Valid Form 15H:
 *     1) The assessee must be a Resident Senior Citizen (age 60 years or more during the previous year).
 *     2) The final estimated tax liability on total income for the financial year (after Chapter VI-A deductions
 *        and Section 87A rebate) must be NIL (₹0).
 *     Note: Unlike Form 15G (where total interest cannot exceed basic exemption limit), Form 15H has NO such restriction!
 *     The total interest income CAN exceed the basic exemption limit (₹3,00,000 or ₹7,00,000 under new regime) as long
 *     as the final net tax payable is ZERO (e.g. wiped out by deductions and Section 87A rebate).
 * - Rule 29C Filing Requirement:
 *   - Payer (Post Office / Bank) must electronically deliver Form 15H particulars to the Principal Chief Commissioner/
 *     Chief Commissioner by the 7th day of the month following each quarter.
 */

export interface ScssForm15hInput {
  ageYears: number; // Must be >= 60
  isResident: boolean;
  annualScssInterestEarned: number;
  otherTaxableIncome: number;
  chapter6aDeductions: number; // 80C, 80D, 80TTB (₹50k for seniors), etc.
  taxRegime: "OLD_REGIME" | "NEW_REGIME";
  hasValidPan: boolean;
}

export interface ScssForm15hResult {
  isForm15hEligible: boolean;
  isSeniorCitizen: boolean;
  grossTotalIncome: number;
  netTaxableIncome: number;
  estimatedTaxPayableBefore87A: number;
  section87aRebateAmount: number;
  netFinalTaxLiability: number;
  isTdsWaiverApproved: boolean;
  tdsSavedAmount: number;
  disqualificationReasons: string[];
  complianceNotes: string[];
}

export const SENIOR_CITIZEN_MIN_AGE = 60;
export const SEC_194A_SENIOR_THRESHOLD = 50000; // ₹50,000
export const SEC_80TTB_MAX_DEDUCTION = 50000; // ₹50,000 for seniors

export function evaluateScssForm15hEligibility(input: ScssForm15hInput): ScssForm15hResult {
  const {
    ageYears,
    isResident,
    annualScssInterestEarned,
    otherTaxableIncome,
    chapter6aDeductions,
    taxRegime,
    hasValidPan,
  } = input;

  const disqualificationReasons: string[] = [];
  const complianceNotes: string[] = [];

  const isSeniorCitizen = ageYears >= SENIOR_CITIZEN_MIN_AGE;

  if (!isResident) {
    disqualificationReasons.push("Section 197A(1C): Form 15H is strictly restricted to Resident individuals. NRIs cannot submit.");
  }

  if (!isSeniorCitizen) {
    disqualificationReasons.push(
      `Section 197A(1C): Individual must be 60 years or older during the financial year. Current age: ${ageYears}.`
    );
  }

  if (!hasValidPan) {
    disqualificationReasons.push("Section 206AA: Valid PAN is mandatory for submitting Form 15H. Without PAN, declaration is invalid.");
  }

  const grossTotalIncome = annualScssInterestEarned + otherTaxableIncome;
  let netTaxableIncome = grossTotalIncome;

  if (taxRegime === "OLD_REGIME") {
    // In Old Regime, Chapter VI-A deductions apply
    netTaxableIncome = Math.max(0, grossTotalIncome - chapter6aDeductions);
  } else {
    // In New Regime, standard deduction only (assumed 0 or standard deductions for salary/pension)
    netTaxableIncome = grossTotalIncome;
  }

  // Calculate tax under Old vs New Regime
  let tax = 0;
  let maxRebate87a = 0;

  if (taxRegime === "OLD_REGIME") {
    // Senior citizen slab (Old Regime): 0-3L Nil, 3-5L 5%, 5-10L 20%, >10L 30%
    if (netTaxableIncome <= 300000) {
      tax = 0;
    } else if (netTaxableIncome <= 500000) {
      tax = (netTaxableIncome - 300000) * 0.05;
    } else if (netTaxableIncome <= 1000000) {
      tax = 10000 + (netTaxableIncome - 500000) * 0.2;
    } else {
      tax = 110000 + (netTaxableIncome - 1000000) * 0.3;
    }
    // Sec 87A rebate up to ₹12,500 if income <= ₹5,00,000
    if (netTaxableIncome <= 500000) {
      maxRebate87a = 12500;
    }
  } else {
    // New Tax Regime:
    // 0-3L Nil, 3-7L slabs; Sec 87A rebate covers income up to ₹7,00,000 (tax up to ₹25,000)
    if (netTaxableIncome <= 300000) {
      tax = 0;
    } else if (netTaxableIncome <= 600000) {
      tax = (netTaxableIncome - 300000) * 0.05;
    } else if (netTaxableIncome <= 700000) {
      tax = 15000 + (netTaxableIncome - 600000) * 0.1;
    } else if (netTaxableIncome <= 900000) {
      tax = 25000 + (netTaxableIncome - 700000) * 0.1;
    } else if (netTaxableIncome <= 1200000) {
      tax = 45000 + (netTaxableIncome - 900000) * 0.15;
    } else if (netTaxableIncome <= 1500000) {
      tax = 90000 + (netTaxableIncome - 1200000) * 0.2;
    } else {
      tax = 150000 + (netTaxableIncome - 1500000) * 0.3;
    }

    if (netTaxableIncome <= 700000) {
      maxRebate87a = 25000;
    }
  }

  const rebate87a = Math.min(tax, maxRebate87a);
  const netFinalTax = Math.round(tax - rebate87a);

  if (netFinalTax > 0) {
    disqualificationReasons.push(
      `Section 197A(1C) condition breached: Estimated final tax liability is ₹${netFinalTax.toLocaleString(
        "en-IN"
      )} (must be exactly NIL). Form 15H cannot be submitted.`
    );
  }

  const isEligible = disqualificationReasons.length === 0;
  const standardTdsAmount = Math.round((annualScssInterestEarned * 10) / 100);

  if (isEligible) {
    complianceNotes.push(
      "Form 15H is 100% VALID. Net tax liability is ₹0 after deductions and Section 87A rebate."
    );
    complianceNotes.push(
      `Zero TDS will be deducted by Post Office / Bank, saving ₹${standardTdsAmount.toLocaleString(
        "en-IN"
      )} in cash withholding.`
    );
    complianceNotes.push("Bank/Post office must file Rule 29C quarterly statement with CIT.");
  }

  return {
    isForm15hEligible: isEligible,
    isSeniorCitizen,
    grossTotalIncome,
    netTaxableIncome,
    estimatedTaxPayableBefore87A: Math.round(tax),
    section87aRebateAmount: Math.round(rebate87a),
    netFinalTaxLiability: netFinalTax,
    isTdsWaiverApproved: isEligible,
    tdsSavedAmount: isEligible ? standardTdsAmount : 0,
    disqualificationReasons,
    complianceNotes,
  };
}

