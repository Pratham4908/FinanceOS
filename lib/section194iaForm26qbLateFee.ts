/**
 * Feature 250: Section 194-IA 30-Day Form 26QB Filing & Section 234E ₹200/Day Late Fee Sentinel
 * Reference: Section 194-IA, Rule 30(2C), Section 234E, Section 201(1A) & Section 271H.
 */

export interface Form26qbLateFeeInput {
  propertyDealConsideration: number; // e.g. ₹80,00,000
  dateOfPaymentOrCreditIso: string; // "YYYY-MM-DD" e.g. "2024-05-10"
  actualDateOfForm26qbFilingIso: string; // "YYYY-MM-DD" e.g. "2024-08-15"
  tdsAmountDeducted: number; // 1% = ₹80,000
}

export interface Form26qbLateFeeResult {
  statutoryDueDateIso: string; // 30 days from end of the month of deduction
  daysOfDelay: number;
  isDelayed: boolean;
  section234eDailyFeeRate: number; // ₹200/day
  grossCalculatedDailyLateFee: number;
  statutoryMaxLateFeeCap: number; // Capped to TDS amount under Sec 234E(2)
  approvedLateFeeAmount: number;
  section201_1aInterest1_5PctPerMonth: number;
  totalPenalPayableToIncomeTax: number;
  isSection271hPenaltyRiskActive: boolean; // Delay > 1 year
  complianceSummary: string;
}

export function calculateSection194iaLateFee(input: Form26qbLateFeeInput): Form26qbLateFeeResult {
  const {
    dateOfPaymentOrCreditIso,
    actualDateOfForm26qbFilingIso,
    tdsAmountDeducted,
  } = input;

  const paymentDate = new Date(dateOfPaymentOrCreditIso);
  const filingDate = new Date(actualDateOfForm26qbFilingIso);

  // End of month of payment
  const year = paymentDate.getFullYear();
  const month = paymentDate.getMonth();
  // Next month day 0 gives last day of current month
  const lastDayOfMonth = new Date(year, month + 1, 0);

  // 30 days from end of month
  const dueDate = new Date(lastDayOfMonth);
  dueDate.setDate(dueDate.getDate() + 30);
  const dueDateIso = dueDate.toISOString().split("T")[0];

  const diffTime = filingDate.getTime() - dueDate.getTime();
  const daysDelay = Math.max(0, Math.floor(diffTime / (1000 * 60 * 60 * 24)));
  const isDelayed = daysDelay > 0;

  const rawDailyFee = daysDelay * 200; // ₹200 per day under Section 234E
  // Section 234E(2) Proviso: The total amount of fee referred to in sub-section (1) shall not exceed the amount of tax deductible
  const maxLateFeeCap = tdsAmountDeducted;
  const approvedLateFee = Math.min(rawDailyFee, maxLateFeeCap);

  // Section 201(1A)(ii) interest: 1.5% per month or part of a month from the date of deduction to date of actual payment
  let monthsDelayForInterest = 0;
  if (isDelayed) {
    monthsDelayForInterest = Math.ceil(daysDelay / 30);
  }
  const interest201 = Math.round(tdsAmountDeducted * 0.015 * monthsDelayForInterest);

  const totalPenal = approvedLateFee + interest201;
  const isSec271hRisk = daysDelay > 365;

  return {
    statutoryDueDateIso: dueDateIso,
    daysOfDelay: daysDelay,
    isDelayed,
    section234eDailyFeeRate: 200,
    grossCalculatedDailyLateFee: rawDailyFee,
    statutoryMaxLateFeeCap: maxLateFeeCap,
    approvedLateFeeAmount: approvedLateFee,
    section201_1aInterest1_5PctPerMonth: interest201,
    totalPenalPayableToIncomeTax: totalPenal,
    isSection271hPenaltyRiskActive: isSec271hRisk,
    complianceSummary: isDelayed
      ? `LATE FILING DEFAULT: Form 26QB filed ${daysDelay} days late (Due date was ${dueDateIso}). Section 234E late fee of ₹${approvedLateFee.toLocaleString()} (₹200/day capped to TDS) + Sec 201(1A) interest of ₹${interest201.toLocaleString()} (1.5%/mo). Total penalty: ₹${totalPenal.toLocaleString()}.`
      : `Timely Form 26QB Compliance: Filed within statutory 30-day window (Due: ${dueDateIso}). Zero Section 234E late fee.`,
  };
}

