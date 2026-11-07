/**
 * Feature 279: Senior Citizens Savings Scheme (SCSS) ₹30 Lakhs Joint Holding & Separate Individual Ceiling Matrix
 * Reference: Senior Citizens' Savings Scheme Rules 2019, Rule 3(1), Rule 5(2); Ministry of Finance Notification.
 */

export interface ScssHouseholdInput {
  spouse1Name: string;
  spouse1Age: number; // e.g. 64
  spouse1PrimaryDeposits: number; // e.g. ₹30,00,000

  spouse2Name: string;
  spouse2Age: number; // e.g. 62
  spouse2PrimaryDeposits: number; // e.g. ₹20,00,000

  jointAccountDepositWhereSpouse1IsPrimary: number; // e.g. ₹30,00,000
  jointAccountDepositWhereSpouse2IsPrimary: number; // e.g. ₹10,00,000

  quarterlyCouponRatePercent?: number; // 8.2% p.a.
}

export interface IndividualScssStatus {
  name: string;
  age: number;
  isEligibleAge60Plus: boolean;
  statutoryIndividualCap: number; // ₹30,00,000
  totalAttributedDeposits: number; // Only primary deposits count under Rule 5(2)
  isWithinStatutoryLimit: boolean;
  excessDepositToRefund: number;
  availableRemainingCap: number;
  annualInterestIncome: number;
  quarterlyInterestIncome: number;
}

export interface ScssHouseholdResult {
  spouse1Status: IndividualScssStatus;
  spouse2Status: IndividualScssStatus;
  householdCombinedEffectiveDeposits: number;
  householdMaximumCombinedCeiling: number; // ₹60,00,000
  householdAnnualInterestIncome: number;
  householdQuarterlyCashFlow: number;
  rule5_2AttributionExplanation: string;
  complianceGuidance: string;
}

const INDIVIDUAL_SCSS_CAP = 3000000; // ₹30 Lakhs
const SCSS_RATE = 8.2; // 8.2% p.a.

export function evaluateScssHouseholdCeiling(input: ScssHouseholdInput): ScssHouseholdResult {
  const {
    spouse1Name,
    spouse1Age,
    spouse1PrimaryDeposits,
    spouse2Name,
    spouse2Age,
    spouse2PrimaryDeposits,
    jointAccountDepositWhereSpouse1IsPrimary,
    jointAccountDepositWhereSpouse2IsPrimary,
    quarterlyCouponRatePercent = SCSS_RATE,
  } = input;

  // Rule 5(2): In a joint account, entire deposit is attributable ONLY to the first account holder
  const spouse1Total = spouse1PrimaryDeposits + jointAccountDepositWhereSpouse1IsPrimary;
  const spouse2Total = spouse2PrimaryDeposits + jointAccountDepositWhereSpouse2IsPrimary;

  const spouse1Eligible = spouse1Age >= 60;
  const spouse2Eligible = spouse2Age >= 60;

  const spouse1Excess = Math.max(0, spouse1Total - INDIVIDUAL_SCSS_CAP);
  const spouse1Accepted = Math.min(spouse1Total, INDIVIDUAL_SCSS_CAP);
  const spouse1Remaining = Math.max(0, INDIVIDUAL_SCSS_CAP - spouse1Accepted);
  const spouse1AnnualInt = Math.round((spouse1Accepted * quarterlyCouponRatePercent) / 100);

  const spouse2Excess = Math.max(0, spouse2Total - INDIVIDUAL_SCSS_CAP);
  const spouse2Accepted = Math.min(spouse2Total, INDIVIDUAL_SCSS_CAP);
  const spouse2Remaining = Math.max(0, INDIVIDUAL_SCSS_CAP - spouse2Accepted);
  const spouse2AnnualInt = Math.round((spouse2Accepted * quarterlyCouponRatePercent) / 100);

  const combinedDeposits = spouse1Accepted + spouse2Accepted;
  const combinedAnnualInt = spouse1AnnualInt + spouse2AnnualInt;
  const combinedQuarterly = Math.round(combinedAnnualInt / 4);

  return {
    spouse1Status: {
      name: spouse1Name,
      age: spouse1Age,
      isEligibleAge60Plus: spouse1Eligible,
      statutoryIndividualCap: INDIVIDUAL_SCSS_CAP,
      totalAttributedDeposits: spouse1Total,
      isWithinStatutoryLimit: spouse1Excess === 0,
      excessDepositToRefund: spouse1Excess,
      availableRemainingCap: spouse1Remaining,
      annualInterestIncome: spouse1AnnualInt,
      quarterlyInterestIncome: Math.round(spouse1AnnualInt / 4),
    },
    spouse2Status: {
      name: spouse2Name,
      age: spouse2Age,
      isEligibleAge60Plus: spouse2Eligible,
      statutoryIndividualCap: INDIVIDUAL_SCSS_CAP,
      totalAttributedDeposits: spouse2Total,
      isWithinStatutoryLimit: spouse2Excess === 0,
      excessDepositToRefund: spouse2Excess,
      availableRemainingCap: spouse2Remaining,
      annualInterestIncome: spouse2AnnualInt,
      quarterlyInterestIncome: Math.round(spouse2AnnualInt / 4),
    },
    householdCombinedEffectiveDeposits: combinedDeposits,
    householdMaximumCombinedCeiling: INDIVIDUAL_SCSS_CAP * 2,
    householdAnnualInterestIncome: combinedAnnualInt,
    householdQuarterlyCashFlow: combinedQuarterly,
    rule5_2AttributionExplanation:
      'Rule 5(2) Mandate: Secondary joint account status does NOT consume the spouse’s individual ₹30 Lakhs ceiling. Each senior spouse possesses an independent ₹30 Lakhs entitlement.',
    complianceGuidance: `SCSS Household Matrix: Combined deployment of ₹${combinedDeposits.toLocaleString()} (out of ₹60L max capacity) yields ₹${combinedQuarterly.toLocaleString()}/quarter (₹${combinedAnnualInt.toLocaleString()}/year) at ${quarterlyCouponRatePercent}%. Protected by dual Section 80TTB ₹50k interest deductions (total ₹1,00,000 tax-free interest).`,
  };
}

