import { FixedDeposit } from "./types";

export type FixedDepositDraft = {
  bankName: string;
  depositAmount: string;
  interestRate: string;
  startDate: string;
  maturityDate: string;
  maturityAmount: string;
  payoutOption: "cumulative" | "monthly_payout" | "quarterly_payout";
  periodicPayoutAmount: string;
  taxSaver80C: boolean;
};

export type FixedDepositDraftValidation = { valid: true; tenureMonths: number } | { valid: false; message: string };

export function isCalendarDate(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec((value || "").trim());
  if (!match) return false;
  const [, yearText, monthText, dayText] = match;
  const year = Number(yearText);
  const month = Number(monthText);
  const day = Number(dayText);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

export function formatCalendarDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function addMonthsToCalendarDate(startDate: string, months: number): string {
  if (!isCalendarDate(startDate)) return "";
  const [year, month, day] = startDate.split("-").map(Number);
  const targetZeroMonth = month - 1 + months;
  const targetYear = year + Math.floor(targetZeroMonth / 12);
  const targetMonthIndex = ((targetZeroMonth % 12) + 12) % 12;
  const maxDayInMonth = new Date(Date.UTC(targetYear, targetMonthIndex + 1, 0)).getUTCDate();
  const clampedDay = Math.min(day, maxDayInMonth);
  return `${targetYear}-${String(targetMonthIndex + 1).padStart(2, "0")}-${String(clampedDay).padStart(2, "0")}`;
}

export function calculateEstimatedFdMaturity(params: {
  principal: number;
  annualRate: number;
  compoundingFrequency: FixedDeposit["compoundingFrequency"];
  payoutOption: FixedDeposit["payoutOption"];
  startDate: string;
  maturityDate: string;
}): { maturityAmount: number; periodicPayoutAmount: number; tenureMonths: number } | null {
  const { principal, annualRate, compoundingFrequency, payoutOption, startDate, maturityDate } = params;
  if (!Number.isFinite(principal) || principal <= 0) return null;
  if (!Number.isFinite(annualRate) || annualRate <= 0 || annualRate > 100) return null;
  if (!isCalendarDate(startDate) || !isCalendarDate(maturityDate) || maturityDate <= startDate) return null;

  const startMs = Date.parse(`${startDate}T00:00:00Z`);
  const maturityMs = Date.parse(`${maturityDate}T00:00:00Z`);
  const days = (maturityMs - startMs) / (1000 * 60 * 60 * 24);
  const years = days / 365;
  const tenureMonths = Math.max(1, Math.round(days / 30.4375));

  if (payoutOption === "monthly_payout") {
    return {
      maturityAmount: Math.round(principal),
      periodicPayoutAmount: Math.round((principal * annualRate) / 100 / 12),
      tenureMonths,
    };
  }
  if (payoutOption === "quarterly_payout") {
    return {
      maturityAmount: Math.round(principal),
      periodicPayoutAmount: Math.round((principal * annualRate) / 100 / 4),
      tenureMonths,
    };
  }

  const periodsPerYear = compoundingFrequency === "monthly" ? 12 : compoundingFrequency === "annual" ? 1 : 4;
  const maturityAmount = Math.round(
    principal * Math.pow(1 + annualRate / 100 / periodsPerYear, periodsPerYear * years)
  );
  return {
    maturityAmount: Math.max(Math.round(principal), maturityAmount),
    periodicPayoutAmount: 0,
    tenureMonths,
  };
}

export function calculateAccruedFdInterest(
  fd: Pick<FixedDeposit, "depositAmount" | "maturityAmount" | "tenureMonths" | "payoutOption" | "periodicPayoutAmount" | "startDate" | "maturityDate">,
  asOf = new Date()
): {
  accruedInterest: number;
  accruedValue: number;
  daysLeft: number;
  progressPercent: number;
  status: "upcoming" | "active" | "matured";
} {
  const startMs = isCalendarDate(fd.startDate) ? Date.parse(`${fd.startDate}T00:00:00Z`) : Number.NaN;
  const endMs = isCalendarDate(fd.maturityDate) ? Date.parse(`${fd.maturityDate}T00:00:00Z`) : Number.NaN;
  const todayKey = formatCalendarDate(asOf);
  const todayUtcMs = Date.parse(`${todayKey}T00:00:00Z`);

  const principal = Math.max(0, Number(fd.depositAmount || 0));
  const payoutMonths = fd.payoutOption === "monthly_payout" ? 1 : fd.payoutOption === "quarterly_payout" ? 3 : 0;
  const payoutCount = payoutMonths > 0 ? Math.floor(Math.max(0, fd.tenureMonths) / payoutMonths) : 0;
  const disbursedTotalInterest = payoutMonths > 0 ? (fd.periodicPayoutAmount || 0) * payoutCount : 0;
  const retainedInterestAtMaturity = Math.max(0, Number(fd.maturityAmount || 0) - principal);
  const totalExpectedInterest =
    fd.payoutOption === "cumulative" ? retainedInterestAtMaturity : Math.max(0, disbursedTotalInterest);

  if (todayKey < fd.startDate || !Number.isFinite(startMs) || !Number.isFinite(endMs) || endMs <= startMs) {
    const daysLeft = Number.isFinite(endMs) ? Math.max(0, Math.ceil((endMs - todayUtcMs) / 86400000)) : 0;
    return {
      accruedInterest: 0,
      accruedValue: Math.round(principal),
      daysLeft,
      progressPercent: 0,
      status: "upcoming",
    };
  }

  if (todayKey >= fd.maturityDate) {
    return {
      accruedInterest: Math.round(totalExpectedInterest),
      // Non-cumulative FDs pay periodic interest out; the remaining FD redemption value at maturity is maturityAmount (principal).
      accruedValue:
        fd.payoutOption === "cumulative"
          ? Math.round(principal + retainedInterestAtMaturity)
          : Math.round(Math.max(principal, Number(fd.maturityAmount || principal))),
      daysLeft: 0,
      progressPercent: 100,
      status: "matured",
    };
  }

  const totalSpan = Math.max(1, endMs - startMs);
  const elapsedSpan = Math.min(totalSpan, Math.max(0, todayUtcMs - startMs));
  const ratio = elapsedSpan / totalSpan;

  if (fd.payoutOption === "cumulative") {
    // Compound growth progression matching principal -> maturityAmount over elapsed ratio
    const impliedGrowthFactor = principal > 0 && retainedInterestAtMaturity > 0
      ? (principal + retainedInterestAtMaturity) / principal
      : 1;
    const accruedInterest = Math.round(principal * (Math.pow(impliedGrowthFactor, ratio) - 1));
    return {
      accruedInterest,
      accruedValue: Math.round(principal + accruedInterest),
      daysLeft: Math.max(0, Math.ceil((endMs - todayUtcMs) / 86400000)),
      progressPercent: Math.min(100, Math.round(ratio * 100)),
      status: "active",
    };
  }

  // Monthly / quarterly payout FD: compute earned payout cycles vs current pending cycle accrual
  const accruedTotal = Math.round(totalExpectedInterest * ratio);
  const periodDays = payoutMonths * 30.4375;
  const elapsedDays = elapsedSpan / 86400000;
  const cycleFraction = periodDays > 0 ? (elapsedDays % periodDays) / periodDays : 0;
  const unrealizedCurrentCycle = Math.round((fd.periodicPayoutAmount || 0) * cycleFraction);

  return {
    accruedInterest: accruedTotal,
    accruedValue: Math.round(principal + unrealizedCurrentCycle),
    daysLeft: Math.max(0, Math.ceil((endMs - todayUtcMs) / 86400000)),
    progressPercent: Math.min(100, Math.round(ratio * 100)),
    status: "active",
  };
}

export function validateFixedDepositDraft(draft: FixedDepositDraft): FixedDepositDraftValidation {
  if (!draft.bankName.trim()) return { valid: false, message: "Please enter the bank or financial institution name." };

  const principal = Number(draft.depositAmount);
  if (!Number.isFinite(principal) || principal <= 0) {
    return { valid: false, message: "Please enter a valid deposit amount greater than zero." };
  }

  const rate = Number(draft.interestRate);
  if (!Number.isFinite(rate) || rate <= 0 || rate > 100) {
    return { valid: false, message: "Enter an annual interest rate greater than 0% and no more than 100%." };
  }

  if (!isCalendarDate(draft.startDate) || !isCalendarDate(draft.maturityDate)) {
    return { valid: false, message: "Enter valid start and maturity dates in YYYY-MM-DD format." };
  }
  if (draft.maturityDate <= draft.startDate) {
    return { valid: false, message: "Maturity date must be after the start date." };
  }

  const startMs = Date.parse(`${draft.startDate}T00:00:00Z`);
  const maturityMs = Date.parse(`${draft.maturityDate}T00:00:00Z`);
  const tenureMonths = Math.max(1, Math.round((maturityMs - startMs) / (1000 * 60 * 60 * 24 * 30.4375)));

  const maturityAmount = Number(draft.maturityAmount);
  if (!Number.isFinite(maturityAmount) || maturityAmount <= 0 || maturityAmount < principal) {
    return { valid: false, message: "Enter a maturity amount that is at least the deposit principal." };
  }
  if (draft.payoutOption !== "cumulative") {
    const periodicPayoutAmount = Number(draft.periodicPayoutAmount);
    if (!Number.isFinite(periodicPayoutAmount) || periodicPayoutAmount <= 0) {
      return { valid: false, message: "Enter the amount paid at each interest payout." };
    }
  }
  if (draft.taxSaver80C && tenureMonths < 60) {
    return { valid: false, message: "A tax-saver fixed deposit generally has a five-year lock-in. Set a maturity date at least five years after the start date or turn off this option." };
  }

  return { valid: true, tenureMonths };
}
