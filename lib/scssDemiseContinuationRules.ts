/**
 * Feature 346: Senior Citizens Savings Scheme (SCSS) Demise Joint Account Continuation & Premature Closure Rules
 *
 * Statutory References:
 * - Senior Citizens Savings Scheme Rules, 2019 (G.S.R. 923(E)).
 * - Ministry of Finance Notification G.S.R. 820(E) (November 2023 Amendment).
 * - POSB Circulars on SCSS Deceased Claim Settlements.
 *
 * Key Statutory Rules:
 * 1. Joint Account / Nominee Transmission:
 *    - Where spouse is joint holder or sole nominee, the spouse is legally permitted to CONTINUE
 *      the SCSS account till original maturity IF the spouse satisfies the eligibility age criteria
 *      (age >= 60, or >= 55 for retired civilian / defense personnel).
 *    - If spouse does not satisfy age eligibility or opts not to continue, the account is closed.
 *    - Non-spouse nominees (children, legal heirs) CANNOT continue the account; mandatory closure.
 * 2. Zero Premature Penalty on Demise:
 *    - Rule 8 premature closure deduction (1.5% if closed before 2 years, 1% if closed between 2-5 years)
 *      is STRICTLY PROHIBITED and WAIVED in cases of demise. Full deposit principal is refunded.
 * 3. Two-Stage Interest Calculation:
 *    - Stage 1: SCSS contractual rate (8.2% p.a.) is credited up to the exact date of demise.
 *    - Stage 2: From the date of demise up to the date of final claim payment, interest is calculated
 *      at the Post Office Savings Account (POSA) rate (4.0% p.a.).
 */

export type ClaimantCategory = 'SPOUSE_JOINT_OR_NOMINEE' | 'NON_SPOUSE_LEGAL_HEIR_OR_NOMINEE';

export interface ScssDemiseInput {
  principalDeposit: number; // Max ₹30,00,000
  claimantCategory: ClaimantCategory;
  claimantAge: number;
  isClaimantRetiredCivilianOrDefense?: boolean;
  spouseWishesToContinueAccount: boolean;
  daysHeldBeforeDemise: number;
  daysBetweenDemiseAndFinalClaim: number;
  scssContractualRatePercent?: number; // Default 8.2%
  posaSavingsRatePercent?: number; // Default 4.0%
}

export interface ScssDemiseResult {
  canSpouseContinueAccount: boolean;
  isAccountClosureMandatory: boolean;
  statusHeadline: string;
  principalRefundable: number;
  interestPaidAtScssRate: number;
  postDemiseInterestAtPosaRate: number;
  totalPayoutToClaimant: number;
  penaltyDeducted: number; // Always ₹0 on demise
  penaltySavingsComparedToVoluntaryPrematureExit: number;
  notes: string[];
}

export const SCSS_DEFAULT_RATE = 0.082; // 8.2%
export const POSA_DEFAULT_RATE = 0.04; // 4.0%

export function calculateScssDemiseClaimStatus(input: ScssDemiseInput): ScssDemiseResult {
  const notes: string[] = [];
  const principal = Math.max(0, input.principalDeposit);
  const scssRate = input.scssContractualRatePercent
    ? input.scssContractualRatePercent / 100
    : SCSS_DEFAULT_RATE;
  const posaRate = input.posaSavingsRatePercent
    ? input.posaSavingsRatePercent / 100
    : POSA_DEFAULT_RATE;

  const daysPre = Math.max(0, input.daysHeldBeforeDemise);
  const daysPost = Math.max(0, input.daysBetweenDemiseAndFinalClaim);

  // Evaluate spouse continuation eligibility
  let canSpouseContinue = false;
  if (input.claimantCategory === 'SPOUSE_JOINT_OR_NOMINEE') {
    const minAge = input.isClaimantRetiredCivilianOrDefense ? 55 : 60;
    if (input.claimantAge >= minAge && input.spouseWishesToContinueAccount) {
      canSpouseContinue = true;
    }
  }

  const isMandatoryClosure = !canSpouseContinue;

  // Compute Stage 1 & 2 interest
  const interestPre = (principal * scssRate * daysPre) / 365;
  const interestPost = isMandatoryClosure ? (principal * posaRate * daysPost) / 365 : 0;

  // Voluntary exit penalty comparison
  let voluntaryPenaltyRate = 0;
  if (daysPre < 730) {
    voluntaryPenaltyRate = 0.015; // 1.5%
  } else if (daysPre < 1825) {
    voluntaryPenaltyRate = 0.01; // 1.0%
  }
  const penaltySaved = principal * voluntaryPenaltyRate;

  if (canSpouseContinue) {
    notes.push(
      `Eligible spouse (age ${input.claimantAge}) satisfies Rule 4 age criteria and successfully elects to continue SCSS account till original 5-year maturity.`,
    );
    notes.push(
      `Quarterly SCSS interest continues to accrue at ${(scssRate * 100).toFixed(1)}% p.a. into spouse's bank/POSB account.`,
    );
  } else if (input.claimantCategory === 'NON_SPOUSE_LEGAL_HEIR_OR_NOMINEE') {
    notes.push(
      'Non-spouse nominees/heirs are statutory barred from continuing the SCSS account under Rule 4. Account must be closed.',
    );
    notes.push(
      'Rule 8 penal deductions (1% / 1.5%) are completely waived under G.S.R. 923(E) on death of primary account holder.',
    );
    notes.push(
      `Post-demise interest for ${daysPost} days calculated at ${(posaRate * 100).toFixed(1)}% POSA savings rate.`,
    );
  } else {
    notes.push(
      `Spouse (age ${input.claimantAge}) opted for closure or did not meet minimum age requirement. Account closed with zero penalty.`,
    );
    notes.push(
      `Post-demise interest for ${daysPost} days calculated at ${(posaRate * 100).toFixed(1)}% POSA savings rate.`,
    );
  }

  const headline = canSpouseContinue
    ? 'ACCOUNT CONTINUED BY SPOUSE (8.2% SCSS RATE)'
    : 'DECEASED CLAIM SETTLEMENT (ZERO PENALTY)';

  return {
    canSpouseContinueAccount: canSpouseContinue,
    isAccountClosureMandatory: isMandatoryClosure,
    statusHeadline: headline,
    principalRefundable: isMandatoryClosure ? principal : 0,
    interestPaidAtScssRate: Math.round(interestPre),
    postDemiseInterestAtPosaRate: Math.round(interestPost),
    totalPayoutToClaimant: isMandatoryClosure
      ? Math.round(principal + interestPre + interestPost)
      : Math.round(interestPre),
    penaltyDeducted: 0,
    penaltySavingsComparedToVoluntaryPrematureExit: Math.round(penaltySaved),
    notes,
  };
}
