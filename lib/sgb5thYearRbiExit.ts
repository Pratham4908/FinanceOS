/**
 * Feature 190: Sovereign Gold Bond (SGB) Premature RBI Redemption 5th Year Window
 * Reference: RBI Operational Guidelines for Sovereign Gold Bonds & Section 47(viic) Income Tax Act.
 */

export interface Sgb5thYearExitInput {
  issueDate: string; // ISO string e.g. "2019-11-20"
  requestDate: string; // ISO string e.g. "2024-11-20"
  unitsInGrams: number;
  issuePricePerGram: number; // e.g. ₹3,800
  ibja3DayAveragePrice: number; // e.g. ₹7,650
  isSubmittedToBankPriorWindow: boolean; // Bank notice submitted 10-30 days before coupon date
}

export interface Sgb5thYearExitResult {
  isEligibleForRbiWindow: boolean;
  yearsHeld: number;
  redemptionPricePerGram: number;
  grossRedemptionProceeds: number;
  capitalGainPerGram: number;
  totalCapitalGains: number;
  capitalGainsTaxRate: number; // 0% under Sec 47(viic)
  capitalGainsTaxPayable: number; // 0
  netDisbursementToBank: number;
  statusMessage: string;
}

export function evaluateSgb5thYearRbiExit(input: Sgb5thYearExitInput): Sgb5thYearExitResult {
  const {
    issueDate,
    requestDate,
    unitsInGrams,
    issuePricePerGram,
    ibja3DayAveragePrice,
    isSubmittedToBankPriorWindow,
  } = input;

  const start = new Date(issueDate);
  const current = new Date(requestDate);
  const diffTime = current.getTime() - start.getTime();
  const diffYears = Number((diffTime / (1000 * 60 * 60 * 24 * 365.25)).toFixed(2));

  // Minimum holding period is 5 years from issuance date
  if (diffYears < 5.0) {
    return {
      isEligibleForRbiWindow: false,
      yearsHeld: diffYears,
      redemptionPricePerGram: 0,
      grossRedemptionProceeds: 0,
      capitalGainPerGram: 0,
      totalCapitalGains: 0,
      capitalGainsTaxRate: 12.5, // Secondary market rate post Budget 2024
      capitalGainsTaxPayable: 0,
      netDisbursementToBank: 0,
      statusMessage: `Premature RBI redemption window opens only after completion of 5 years (currently held: ${diffYears} yrs). Only secondary exchange trading allowed.`,
    };
  }

  if (!isSubmittedToBankPriorWindow) {
    return {
      isEligibleForRbiWindow: false,
      yearsHeld: diffYears,
      redemptionPricePerGram: 0,
      grossRedemptionProceeds: 0,
      capitalGainPerGram: 0,
      totalCapitalGains: 0,
      capitalGainsTaxRate: 0,
      capitalGainsTaxPayable: 0,
      netDisbursementToBank: 0,
      statusMessage:
        "Redemption application must be submitted to receiving office/bank at least 10–30 days before coupon payment date.",
    };
  }

  const grossProceeds = Math.round(unitsInGrams * ibja3DayAveragePrice);
  const capitalGainPerGram = ibja3DayAveragePrice - issuePricePerGram;
  const totalGains = Math.round(unitsInGrams * capitalGainPerGram);

  // Under Section 47(viic), redemption of SGBs by an individual on RBI premature window or maturity is 100% EXEMPT from LTCG tax!
  return {
    isEligibleForRbiWindow: true,
    yearsHeld: diffYears,
    redemptionPricePerGram: ibja3DayAveragePrice,
    grossRedemptionProceeds: grossProceeds,
    capitalGainPerGram,
    totalCapitalGains: totalGains,
    capitalGainsTaxRate: 0,
    capitalGainsTaxPayable: 0,
    netDisbursementToBank: grossProceeds,
    statusMessage:
      "RBI 5th year exit window active: Redemption payout credited at 3-day IBJA gold average with 100% tax exemption under Section 47(viic).",
  };
}
