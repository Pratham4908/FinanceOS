/**
 * Feature 198: Mahila Samman Savings Certificate (MSSC) ₹2 Lakh Cap & TDS-Free Interest Engine
 * Reference: Mahila Samman Savings Certificate Scheme 2023, CBDT Notification No. 27/2023.
 */

export interface MsscInput {
  isFemaleOrGirlChild: boolean;
  depositAmount: number; // Max ₹2,00,000 statutory ceiling
  monthsCompleted: number; // 24 months total tenor
  requestedPartialWithdrawalAmount?: number; // Up to 40% after 1 year
}

export interface MsscResult {
  isEligible: boolean;
  acceptedDepositAmount: number;
  excessDepositRejected: number;
  statutoryMaxLimit: number; // ₹2 Lakhs
  annualInterestRate: number; // 7.5% p.a.
  compoundingFrequency: "QUARTERLY";
  maturityMaturityGrossValue: number;
  totalInterestAccrued: number;
  tdsWithheldAtSource: number; // 0 (CBDT Notification 27/2023 exempts from 194A TDS)
  isPartialWithdrawalAllowed: boolean;
  maxPermissibleWithdrawal: number;
  actualPartialWithdrawalDisbursed: number;
  taxableUnderHead: string;
  regulatoryNote: string;
}

const MSSC_MAX_LIMIT = 200000; // ₹2 Lakhs statutory cap

export function calculateMsscInvestment(input: MsscInput): MsscResult {
  const {
    isFemaleOrGirlChild,
    depositAmount,
    monthsCompleted,
    requestedPartialWithdrawalAmount = 0,
  } = input;

  if (!isFemaleOrGirlChild) {
    return {
      isEligible: false,
      acceptedDepositAmount: 0,
      excessDepositRejected: depositAmount,
      statutoryMaxLimit: MSSC_MAX_LIMIT,
      annualInterestRate: 7.5,
      compoundingFrequency: "QUARTERLY",
      maturityMaturityGrossValue: 0,
      totalInterestAccrued: 0,
      tdsWithheldAtSource: 0,
      isPartialWithdrawalAllowed: false,
      maxPermissibleWithdrawal: 0,
      actualPartialWithdrawalDisbursed: 0,
      taxableUnderHead: "N/A",
      regulatoryNote:
        "MSSC scheme is exclusively for women or a girl child (opened by guardian). Ineligible for male applicants.",
    };
  }

  const acceptedDeposit = Math.min(depositAmount, MSSC_MAX_LIMIT);
  const excessRejected = Math.max(0, depositAmount - acceptedDeposit);

  // Interest rate: 7.5% compounded quarterly: A = P * (1 + r/400)^(4*t)
  // For 2 years (8 quarters):
  const quarters = Math.min(8, Math.floor(monthsCompleted / 3));
  const quarterlyRate = 7.5 / 400; // 0.01875
  const compoundFactor = Math.pow(1 + quarterlyRate, quarters);
  const accruedValueBeforeWithdrawal = Math.round(acceptedDeposit * compoundFactor);
  const totalInterest = accruedValueBeforeWithdrawal - acceptedDeposit;

  // Partial withdrawal rule: Allowed after 1 complete year (12 months), up to 40% of the balance
  const isPartialEligible = monthsCompleted >= 12;
  const maxPartial = isPartialEligible ? Math.round(acceptedDeposit * 0.4) : 0;
  const actualPartialDisbursed = Math.min(requestedPartialWithdrawalAmount, maxPartial);

  return {
    isEligible: true,
    acceptedDepositAmount: acceptedDeposit,
    excessDepositRejected: excessRejected,
    statutoryMaxLimit: MSSC_MAX_LIMIT,
    annualInterestRate: 7.5,
    compoundingFrequency: "QUARTERLY",
    maturityMaturityGrossValue: accruedValueBeforeWithdrawal - actualPartialDisbursed,
    totalInterestAccrued: totalInterest,
    tdsWithheldAtSource: 0, // CBDT Notification 27/2023 specifically exempts MSSC from Section 194A TDS!
    isPartialWithdrawalAllowed: isPartialEligible,
    maxPermissibleWithdrawal: maxPartial,
    actualPartialWithdrawalDisbursed: actualPartialDisbursed,
    taxableUnderHead: "Income from Other Sources (Slab Rates)",
    regulatoryNote:
      "MSSC interest is completely exempt from Section 194A TDS at source under CBDT Notification 27/2023 (though taxable at slab rates in ITR). Maximum cap ₹2,00,000 enforced.",
  };
}
