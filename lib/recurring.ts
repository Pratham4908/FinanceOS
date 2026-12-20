import { Transaction } from "./types";
import { createId } from "./id";

export type RecurringRule = {
  id: string;
  name: string;
  accountId: string;
  amount: number;
  type: "income" | "expense";
  category: string;
  merchant?: string;
  frequency: "weekly" | "monthly" | "yearly";
  nextRun: string;
  active: boolean;
  anchorDay?: number;
};

const MAX_CATCHUP_OCCURRENCES = 500;
const ALLOWED_FREQUENCIES = new Set<RecurringRule["frequency"]>([
  "weekly",
  "monthly",
  "yearly",
]);

function addMonthsClampedUTC(base: Date, monthsToAdd: number, preferredDay?: number): Date {
  const year = base.getUTCFullYear();
  const month = base.getUTCMonth();
  const anchor = preferredDay && preferredDay >= 1 && preferredDay <= 31 ? preferredDay : base.getUTCDate();

  const totalMonths = month + monthsToAdd;
  const targetYear = year + Math.floor(totalMonths / 12);
  const targetMonth = ((totalMonths % 12) + 12) % 12;
  const maxDayInTargetMonth = new Date(Date.UTC(targetYear, targetMonth + 1, 0)).getUTCDate();
  const clampedDay = Math.min(anchor, maxDayInTargetMonth);

  return new Date(
    Date.UTC(
      targetYear,
      targetMonth,
      clampedDay,
      base.getUTCHours(),
      base.getUTCMinutes(),
      base.getUTCSeconds(),
      base.getUTCMilliseconds()
    )
  );
}

export function nextOccurrence(
  rule: RecurringRule,
  from = new Date()
) {
  const d = new Date(from);
  if (Number.isNaN(d.getTime())) {
    return new Date().toISOString();
  }

  if (rule.frequency === "weekly") {
    d.setUTCDate(d.getUTCDate() + 7);
    return d.toISOString();
  }

  if (rule.frequency === "monthly") {
    return addMonthsClampedUTC(d, 1, rule.anchorDay).toISOString();
  }

  if (rule.frequency === "yearly") {
    return addMonthsClampedUTC(d, 12, rule.anchorDay).toISOString();
  }

  throw new Error(`Unsupported recurring frequency: ${String((rule as { frequency?: unknown }).frequency)}`);
}

export function materializeDueRules(
  rules: RecurringRule[],
  now = new Date()
) {
  const due: RecurringRule[] = [];

  const updated = rules.map((rule) => {
    if (!rule.active || !ALLOWED_FREQUENCIES.has(rule.frequency)) {
      return rule;
    }

    let nextRun = new Date(rule.nextRun);

    if (Number.isNaN(nextRun.getTime())) {
      return rule;
    }

    if (nextRun > now) {
      return rule;
    }

    // Preserve the rule's anchor day across month-end clamps (e.g., Jan 31 -> Feb 28 -> Mar 31)
    const anchorDay = rule.anchorDay ?? nextRun.getUTCDate();
    const anchoredRule: RecurringRule = { ...rule, anchorDay };

    let count = 0;
    while (nextRun <= now && count < MAX_CATCHUP_OCCURRENCES) {
      due.push({
        ...anchoredRule,
        nextRun: nextRun.toISOString(),
      });

      const candidate = new Date(nextOccurrence(anchoredRule, nextRun));
      if (Number.isNaN(candidate.getTime()) || candidate.getTime() <= nextRun.getTime()) {
        break;
      }
      nextRun = candidate;
      count += 1;
    }

    return {
      ...anchoredRule,
      nextRun: nextRun.toISOString(),
    };
  });

  return {
    due,
    updated,
  };
}

export function transactionFromRule(
  rule: RecurringRule,
  date = new Date()
): Transaction {
  const occurrenceDate = date.toISOString();

  return {
    id: createId(),
    accountId: rule.accountId,
    amount: rule.amount,
    type: rule.type,
    category: rule.category,
    merchant: rule.merchant,
    date: occurrenceDate,
    source: "recurring",
    externalId: `recurring:${rule.id}:${occurrenceDate}`,
  };
}
