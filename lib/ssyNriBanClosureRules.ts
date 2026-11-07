/**
 * Feature 272: Sukanya Samriddhi Yojana (SSY) Change of Residential Status NRI Ban & Automatic Closure Rules
 * Reference: Sukanya Samriddhi Account Rules 2019, Rule 11, Ministry of Finance Notification G.S.R. 914(E).
 */

export interface SsyNriStatusInput {
  accountBalanceAtDateOfStatusChange: number; // e.g. ₹8,00,000
  ssyInterestRatePercent: number; // 8.2% p.a.
  dateOfAccountOpening: string;
  dateOfNriStatusAcquisition: string; // YYYY-MM-DD
  dateOfNoticeToBank: string; // YYYY-MM-DD
  subsequentDepositsMadeAfterNriDate: number; // e.g. ₹50,000 made inadvertently
}

export interface SsyNriStatusResult {
  isDeemedPrematurelyClosed: boolean;
  isNoticeWithinStatutoryOneMonthWindow: boolean;
  statutoryClosureDate: string;
  validRefundPrincipal: number;
  invalidPostStatusDepositsToRefundWithoutInterest: number;
  postStatusInterestPenaltyForfeiture: number; // Forfeited interest credited after NRI date
  netPayableToGuardianOrGirlChild: number;
  complianceGuidance: string;
}

const POSA_RATE_PERCENT = 4.0; // Post Office Savings Account rate

export function evaluateSsyNriBanClosure(input: SsyNriStatusInput): SsyNriStatusResult {
  const {
    accountBalanceAtDateOfStatusChange,
    ssyInterestRatePercent,
    dateOfNriStatusAcquisition,
    dateOfNoticeToBank,
    subsequentDepositsMadeAfterNriDate,
  } = input;

  const nriDate = new Date(dateOfNriStatusAcquisition).getTime();
  const noticeDate = new Date(dateOfNoticeToBank).getTime();
  const daysDifference = Math.max(0, Math.floor((noticeDate - nriDate) / (1000 * 60 * 60 * 24)));

  const isWithinOneMonth = daysDifference <= 31;

  // Under Rule 11(1), account is deemed closed from date of NRI acquisition
  // Interest stops immediately from date of status change
  // If notice was delayed, any interest earned at SSY rate during that delay is forfeited or converted to POSA
  const ssyDaily = ssyInterestRatePercent / 100 / 365;
  const posaDaily = POSA_RATE_PERCENT / 100 / 365;

  const extraSsyInterestCredited = Math.round(
    accountBalanceAtDateOfStatusChange * ssyDaily * daysDifference
  );
  const posaAllowedInterest = Math.round(
    accountBalanceAtDateOfStatusChange * posaDaily * daysDifference
  );
  const interestPenaltyForfeited = Math.max(0, extraSsyInterestCredited - posaAllowedInterest);

  const netPayable =
    accountBalanceAtDateOfStatusChange +
    subsequentDepositsMadeAfterNriDate +
    posaAllowedInterest;

  return {
    isDeemedPrematurelyClosed: true,
    isNoticeWithinStatutoryOneMonthWindow: isWithinOneMonth,
    statutoryClosureDate: dateOfNriStatusAcquisition,
    validRefundPrincipal: accountBalanceAtDateOfStatusChange,
    invalidPostStatusDepositsToRefundWithoutInterest: subsequentDepositsMadeAfterNriDate,
    postStatusInterestPenaltyForfeiture: interestPenaltyForfeited,
    netPayableToGuardianOrGirlChild: netPayable,
    complianceGuidance: `Rule 11 Statutory Deemed Closure: Account stands deemed closed on ${dateOfNriStatusAcquisition}. SSY 8.2% rate terminated. Post-NRI deposits (₹${subsequentDepositsMadeAfterNriDate.toLocaleString()}) refunded with zero interest. Post-change interest downgraded to Post Office Savings Bank rate (4%). ${
      isWithinOneMonth
        ? 'Notice submitted within mandatory 30-day window.'
        : 'Notice delayed; penal interest adjustment enforced.'
    }`,
  };
}

