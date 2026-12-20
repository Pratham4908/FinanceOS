import { Snapshot } from "./networth";
import { materializeDueRules, RecurringRule, transactionFromRule } from "./recurring";
import { Account, Asset, FixedDeposit, Liability } from "./types";
import { HoldingValuationInput, netWorth, toLocalDateKey, totalAssets, totalLiabilities } from "./finance";

export function createDailySnapshot(
  accounts: Account[],
  assets: Asset[],
  liabilities: Liability[],
  existing: Snapshot[],
  now = new Date(),
  holdings: HoldingValuationInput[] = [],
  fixedDeposits: Pick<FixedDeposit, "depositAmount">[] = []
) {
  const day = toLocalDateKey(now);
  if (!day || existing.some((s) => toLocalDateKey(s.date) === day)) return null;
  return {
    id: `snap_${day}`,
    date: now.toISOString(),
    netWorth: netWorth(accounts, assets, liabilities, holdings, fixedDeposits),
    assets: totalAssets(accounts, assets, holdings, fixedDeposits),
    liabilities: totalLiabilities(accounts, liabilities),
  };
}

export function executeDueRecurring(rules: RecurringRule[], now = new Date()) {
  const { due, updated } = materializeDueRules(rules, now);

  const transactions = due.map((rule) =>
    transactionFromRule(rule, new Date(rule.nextRun))
  );

  return {
    transactions,
    rules: updated,
  };
}
