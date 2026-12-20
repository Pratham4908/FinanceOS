import { Account, Asset, FixedDeposit, Liability } from "./types";
import { HoldingValuationInput, netWorth, totalAssets, totalLiabilities } from "./finance";

export type Snapshot = { id: string; date: string; netWorth: number; assets: number; liabilities: number };

export function sortSnapshots(snapshots: Snapshot[]): Snapshot[] {
  return [...snapshots].sort((a, b) => {
    const ta = new Date(a.date).getTime();
    const tb = new Date(b.date).getTime();
    if (Number.isFinite(ta) && Number.isFinite(tb)) return ta - tb;
    return String(a.date).localeCompare(String(b.date));
  });
}

export function makeSnapshot(
  accounts: Account[],
  assets: Asset[],
  liabilities: Liability[],
  date = new Date(),
  holdings: HoldingValuationInput[] = [],
  fixedDeposits: Pick<FixedDeposit, "depositAmount">[] = []
): Snapshot {
  return {
    id: `snap_${date.getTime()}`,
    date: date.toISOString(),
    netWorth: netWorth(accounts, assets, liabilities, holdings, fixedDeposits),
    assets: totalAssets(accounts, assets, holdings, fixedDeposits),
    liabilities: totalLiabilities(accounts, liabilities),
  };
}

export function changePct(current: number, previous: number) {
  return previous ? ((current - previous) / Math.abs(previous)) * 100 : 0;
}

export function seriesChange(s: Snapshot[]) {
  const ordered = sortSnapshots(s);
  if (ordered.length < 2) return null;
  const a = ordered[ordered.length - 2];
  const b = ordered[ordered.length - 1];
  return { amount: b.netWorth - a.netWorth, percent: changePct(b.netWorth, a.netWorth) };
}
