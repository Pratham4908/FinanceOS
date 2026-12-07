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

function isCalendarDate(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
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
  const startMs = Date.parse(`${fd.startDate}T00:00:00`);
  const endMs = Date.parse(`${fd.maturityDate}T00:00:00`);
  const todayKey = formatCalendarDate(asOf);
  const todayMs = asOf.getTime();

  const payoutMonths = fd.payoutOption === "monthly_payout" ? 1 : fd.payoutOption === "quarterly_payout" ? 3 : 0;
  const payoutCount = payoutMonths > 0 ? Math.floor(fd.tenureMonths / payoutMonths) : 0;
  const totalExpectedReturn = fd.maturityAmount + (fd.periodicPayoutAmount || 0) * payoutCount;
  const totalExpectedInterest = Math.max(0, totalExpectedReturn - fd.depositAmount);

  if (todayKey < fd.startDate || !Number.isFinite(startMs) || !Number.isFinite(endMs) || endMs <= startMs) {
    const daysLeft = Number.isFinite(endMs) ? Math.max(0, Math.ceil((endMs - todayMs) / 86400000)) : 0;
    return {
      accruedInterest: 0,
      accruedValue: fd.depositAmount,
      daysLeft,
      progressPercent: 0,
      status: "upcoming",
    };
  }

  if (todayKey >= fd.maturityDate) {
    return {
      accruedInterest: Math.round(totalExpectedInterest),
      accruedValue: Math.round(fd.depositAmount + totalExpectedInterest),
      daysLeft: 0,
      progressPercent: 100,
      status: "matured",
    };
  }

  const totalSpan = Math.max(1, endMs - startMs);
  const elapsedSpan = Math.min(totalSpan, Math.max(0, todayMs - startMs));
  const ratio = elapsedSpan / totalSpan;
  const accruedInterest = Math.round(totalExpectedInterest * ratio);
  return {
    accruedInterest,
    accruedValue: Math.round(fd.depositAmount + accruedInterest),
    daysLeft: Math.max(0, Math.ceil((endMs - todayMs) / 86400000)),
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
