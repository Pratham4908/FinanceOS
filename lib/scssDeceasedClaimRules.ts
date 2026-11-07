/**
 * Feature 256: Senior Citizens Savings Scheme (SCSS) Joint Account Death Benefit & Immediate Closure Rules
 * Reference: Senior Citizens' Savings Scheme Rules 2019, Rule 6(3), Rule 7 & Rule 8.
 */

export interface ScssDeceasedClaimInput {
  depositAmount: number; // e.g. ₹15,00,000
  quarterlyInterestRatePercent: number; // e.g. 8.2% p.a.
  dateOfAccountOpening: string; // YYYY-MM-DD
  dateOfDemise: string; // YYYY-MM-DD
  dateOfClaimSettlement: string; // YYYY-MM-DD
  accountType: 'SINGLE' | 'JOINT_WITH_SPOUSE';
  isSpouseClaimant: boolean;
  spouseAgeAtDemise?: number; // e.g. 58 or 62
  spouseExistingScssBalance?: number; // e.g. ₹10,00,000 (subject to ₹30L limit)
  electsToContinueAccountAsSpouse?: boolean;
}

export interface ScssDeceasedClaimResult {
  canSpouseContinueAccount: boolean;
  spouseContinuationStatusReason: string;
  isAccountClosedOnDemise: boolean;
  demiseInterestAccrualAtScssRate: number; // Up to date of demise at 8.2%
  postDemiseInterestAccrualAtPosaRate: number; // Post demise till payout at 4.0% POSA rate
  totalPayableToNomineeOrSpouse: number;
  prematureDeductionPenaltyWaived: boolean; // Always true under Rule 8(3) on demise!
  complianceGuidance: string;
}

const POSA_RATE_PERCENT = 4.0; // Post Office Savings Account rate for post-death window
const SCSS_MAX_CAP = 3000000; // ₹30 Lakhs cap per depositor

export function evaluateScssDeceasedClaim(input: ScssDeceasedClaimInput): ScssDeceasedClaimResult {
  const {
    depositAmount,
    quarterlyInterestRatePercent = 8.2,
    dateOfAccountOpening,
    dateOfDemise,
    dateOfClaimSettlement,
    accountType,
    isSpouseClaimant,
    spouseAgeAtDemise = 60,
    spouseExistingScssBalance = 0,
    electsToContinueAccountAsSpouse = false,
  } = input;

  const openingTime = new Date(dateOfAccountOpening).getTime();
  const demiseTime = new Date(dateOfDemise).getTime();
  const settlementTime = new Date(dateOfClaimSettlement).getTime();

  // Days calculations
  const daysActiveTillDemise = Math.max(0, Math.floor((demiseTime - openingTime) / (1000 * 60 * 60 * 24)));
  const daysPostDemiseTillSettlement = Math.max(0, Math.floor((settlementTime - demiseTime) / (1000 * 60 * 60 * 24)));

  // Can spouse continue under Rule 6(3)?
  // Spouse must be joint holder or sole nominee, age >= 60 (or 55 retired), and combined SCSS <= ₹30 Lakhs
  const combinedWouldBe = spouseExistingScssBalance + depositAmount;
  let canSpouseContinue = false;
  let spouseReason = '';

  if (accountType === 'JOINT_WITH_SPOUSE' && isSpouseClaimant) {
    if (combinedWouldBe > SCSS_MAX_CAP) {
      canSpouseContinue = false;
      spouseReason = `Combined balance (₹${combinedWouldBe.toLocaleString()}) would exceed statutory ₹30 Lakhs ceiling. Excess must be refunded.`;
    } else {
      canSpouseContinue = true;
      spouseReason = `Spouse meets joint holder status and stays within ₹30L ceiling (₹${combinedWouldBe.toLocaleString()}). Account may continue till 5-year maturity.`;
    }
  } else {
    canSpouseContinue = false;
    spouseReason = 'Account was Single or claimant is non-spouse nominee. Immediate closure required under Rule 7.';
  }

  const willContinue = canSpouseContinue && electsToContinueAccountAsSpouse;

  // Interest calculation
  // Up to demise: SCSS rate
  // Demise to settlement: Post Office Savings Account rate (4%) under Rule 7(3)
  const scssDailyRate = quarterlyInterestRatePercent / 100 / 365;
  const posaDailyRate = POSA_RATE_PERCENT / 100 / 365;

  const demiseInterest = Math.round(depositAmount * scssDailyRate * daysActiveTillDemise);
  const postDemiseInterest = Math.round(depositAmount * posaDailyRate * daysPostDemiseTillSettlement);

  const totalPayable = willContinue ? 0 : depositAmount + demiseInterest + postDemiseInterest;

  return {
    canSpouseContinueAccount: canSpouseContinue,
    spouseContinuationStatusReason: spouseReason,
    isAccountClosedOnDemise: !willContinue,
    demiseInterestAccrualAtScssRate: demiseInterest,
    postDemiseInterestAccrualAtPosaRate: postDemiseInterest,
    totalPayableToNomineeOrSpouse: totalPayable,
    prematureDeductionPenaltyWaived: true, // Demise waiver under Rule 8(3)
    complianceGuidance: willContinue
      ? `Account continued by surviving spouse. SCSS quarterly interest will continue to be paid at ${quarterlyInterestRatePercent}% p.a. into spouse's linked savings account.`
      : `Account closed on death of depositor. 100% principal (₹${depositAmount.toLocaleString()}) + interest till demise at ${quarterlyInterestRatePercent}% (₹${demiseInterest.toLocaleString()}) + POSA interest till settlement at 4% (₹${postDemiseInterest.toLocaleString()}) payable with ZERO premature withdrawal deduction.`,
  };
}

