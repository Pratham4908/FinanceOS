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

export type ProjectedRecurringOccurrence = {
  ruleId: string;
  name: string;
  category: string;
  type: "income" | "expense";
  amount: number;
  date: string;
  dateObj: Date;
  frequency: RecurringRule["frequency"];
  accountId: string;
};

function parseLocalRuleDate(raw: string): Date | null {
  if (!raw) return null;
  const trimmed = String(raw).trim();
  const dateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (dateOnly) {
    const d = new Date(Number(dateOnly[1]), Number(dateOnly[2]) - 1, Number(dateOnly[3]), 0, 0, 0, 0);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  const d = new Date(trimmed);
  if (Number.isNaN(d.getTime())) return null;
  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0, 0);
}

function advanceLocalOccurrence(date: Date, frequency: RecurringRule["frequency"], anchorDay?: number): Date {
  const day = anchorDay && anchorDay >= 1 && anchorDay <= 31 ? anchorDay : date.getDate();
  if (frequency === "weekly") {
    const next = new Date(date);
    next.setDate(next.getDate() + 7);
    return next;
  }
  if (frequency === "monthly") {
    const firstNext = new Date(date.getFullYear(), date.getMonth() + 1, 1);
    const maxDay = new Date(firstNext.getFullYear(), firstNext.getMonth() + 1, 0).getDate();
    return new Date(firstNext.getFullYear(), firstNext.getMonth(), Math.min(day, maxDay));
  }
  const targetYear = date.getFullYear() + 1;
  const maxDay = new Date(targetYear, date.getMonth() + 1, 0).getDate();
  return new Date(targetYear, date.getMonth(), Math.min(day, maxDay));
}

function localDateKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function getRecurringOccurrencesInWindow(
  rules: RecurringRule[],
  windowStart: Date,
  windowEnd: Date,
  typeFilter?: RecurringRule["type"]
): ProjectedRecurringOccurrence[] {
  const startDay = new Date(windowStart.getFullYear(), windowStart.getMonth(), windowStart.getDate(), 0, 0, 0, 0);
  const endDay = new Date(windowEnd.getFullYear(), windowEnd.getMonth(), windowEnd.getDate(), 23, 59, 59, 999);
  const out: ProjectedRecurringOccurrence[] = [];

  for (const rule of rules) {
    if (!rule.active || !ALLOWED_FREQUENCIES.has(rule.frequency)) continue;
    if (typeFilter && rule.type !== typeFilter) continue;

    const first = parseLocalRuleDate(rule.nextRun);
    if (!first) continue;

    const anchorDay = rule.anchorDay ?? first.getDate();
    let cursor = first;
    if (cursor < startDay) {
      if (rule.frequency === "weekly") {
        const days = Math.floor((Date.UTC(startDay.getFullYear(), startDay.getMonth(), startDay.getDate()) -
          Date.UTC(first.getFullYear(), first.getMonth(), first.getDate())) / 86400000);
        cursor = new Date(first);
        cursor.setDate(cursor.getDate() + Math.floor(days / 7) * 7);
      } else {
        const months = (startDay.getFullYear() - first.getFullYear()) * 12 + startDay.getMonth() - first.getMonth();
        const jump = rule.frequency === "yearly" ? Math.floor(months / 12) * 12 : months;
        const target = new Date(first.getFullYear(), first.getMonth() + jump, 1);
        const last = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
        cursor = new Date(target.getFullYear(), target.getMonth(), Math.min(anchorDay, last));
      }
      if (cursor < startDay) cursor = advanceLocalOccurrence(cursor, rule.frequency, anchorDay);
    }

    let count = 0;
    while (cursor <= endDay && count < 1500) {
      if (cursor >= startDay) {
        out.push({
          ruleId: rule.id,
          name: rule.name || "Scheduled payment",
          category: rule.category || "Other",
          type: rule.type,
          amount: Math.max(0, Number.isFinite(Number(rule.amount)) ? Number(rule.amount) : 0),
          date: localDateKey(cursor),
          dateObj: new Date(cursor),
          frequency: rule.frequency,
          accountId: rule.accountId,
        });
      }
      const next = advanceLocalOccurrence(cursor, rule.frequency, anchorDay);
      if (next.getTime() <= cursor.getTime()) break;
      cursor = next;
      count += 1;
    }
  }

  return out.sort((a, b) => a.dateObj.getTime() - b.dateObj.getTime());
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
