import { applyTransactionToAccounts } from "./finance";
import { logger } from "./logger";
import { supabase } from "./supabase";
import { getActiveUserId, persistCurrentStoreState, useFinanceStore } from "./store";
import {
  normalizeAccount,
  normalizeAsset,
  normalizeBudget,
  normalizeDocument,
  normalizeFixedDeposit,
  normalizeGoal,
  normalizeHolding,
  normalizeInvestmentTransaction,
  normalizeLiability,
  normalizeRecurring,
  normalizeSavingsSweep,
  normalizeTransaction,
} from "./normalize";
import { setRealtimeStatus } from "./realtimeStatus";

function matchesActiveUser(row: any): boolean {
  const activeUid = getActiveUserId();
  if (!row?.user_id) return true;
  if (!activeUid) return true;
  return String(row.user_id) === String(activeUid);
}

function upsertById<T extends { id: string }>(list: T[], item: T, prepend = true): T[] {
  const idx = list.findIndex((x) => x.id === item.id);
  if (idx >= 0) {
    const copy = list.slice();
    copy[idx] = item;
    return copy;
  }
  return prepend ? [item, ...list] : [...list, item];
}

export function subscribeToFinanceChanges(
  onStatus?: (s: "connected" | "closed" | "error") => void
) {
  if (!supabase) {
    setRealtimeStatus("disconnected");
    return () => {};
  }

  setRealtimeStatus("connecting");
  logger.info("REALTIME START");

  const applySimpleTableEvent = <T extends { id: string }>(
    stateKey:
      | "assets"
      | "liabilities"
      | "goals"
      | "holdings"
      | "recurring"
      | "investmentTransactions"
      | "fixedDeposits"
      | "savingsSweeps"
      | "documents",
    normalizer: (row: any) => T
  ) => {
    return (payload: any) => {
      const state = useFinanceStore.getState();
      const row: any = payload.new || payload.old;
      if (!row?.id || !matchesActiveUser(row)) return;
      const existingList = (state[stateKey] as unknown as T[]) || [];
      if (payload.eventType === "DELETE" || row.is_deleted === true) {
        useFinanceStore.setState({
          [stateKey]: existingList.filter((x) => x.id !== row.id),
        } as any);
        void persistCurrentStoreState().catch(() => {});
        return;
      }
      if (!row.user_id) return;
      const item = normalizer(row);
      useFinanceStore.setState({
        [stateKey]: upsertById(existingList, item),
      } as any);
      void persistCurrentStoreState().catch(() => {});
    };
  };

  const channel = supabase
    .channel("finance-os-private")
    .on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "transactions",
      },
      (payload) => {
        const state = useFinanceStore.getState();
        const row: any = payload.new || payload.old;

        if (!row?.id || !matchesActiveUser(row)) return;

        const existingIndex = state.transactions.findIndex((x) => x.id === row.id);
        const existingTx = existingIndex >= 0 ? state.transactions[existingIndex] : undefined;

        if (payload.eventType === "DELETE" || row.is_deleted === true) {
          let nextAccounts = state.accounts;
          if (existingTx) {
            nextAccounts = applyTransactionToAccounts(nextAccounts, existingTx, -1);
          }
          useFinanceStore.setState({
            transactions: state.transactions.filter((x) => x.id !== row.id),
            accounts: nextAccounts,
          });
          void persistCurrentStoreState().catch(() => {});
          return;
        }

        if (row.user_id) {
          const transaction = normalizeTransaction(row);
          let nextAccounts = state.accounts;

          if (!existingTx) {
            nextAccounts = applyTransactionToAccounts(nextAccounts, transaction, 1);
            useFinanceStore.setState({
              transactions: [transaction, ...state.transactions],
              accounts: nextAccounts,
            });
          } else {
            const unchangedFinancials =
              existingTx.amount === transaction.amount &&
              existingTx.type === transaction.type &&
              existingTx.accountId === transaction.accountId &&
              existingTx.destinationAccountId === transaction.destinationAccountId;
            if (!unchangedFinancials) {
              nextAccounts = applyTransactionToAccounts(nextAccounts, existingTx, -1);
              nextAccounts = applyTransactionToAccounts(nextAccounts, transaction, 1);
            }
            const transactions = state.transactions.slice();
            transactions[existingIndex] = transaction;
            useFinanceStore.setState({
              transactions,
              accounts: nextAccounts,
            });
          }
          void persistCurrentStoreState().catch(() => {});
        }
      }
    )
    .on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "accounts",
      },
      (payload) => {
        const state = useFinanceStore.getState();
        const row: any = payload.new || payload.old;

        if (!row?.id || !matchesActiveUser(row)) return;

        if (payload.eventType === "DELETE" || row.is_deleted === true) {
          useFinanceStore.setState({
            accounts: state.accounts.filter((x) => x.id !== row.id),
            archivedAccounts: (state.archivedAccounts || []).filter((x) => x.id !== row.id),
          });
          void persistCurrentStoreState().catch(() => {});
          return;
        }

        if (row.user_id) {
          const account = normalizeAccount(row);

          if (account.archived) {
            useFinanceStore.setState({
              accounts: state.accounts.filter((x) => x.id !== account.id),
              archivedAccounts: upsertById(state.archivedAccounts || [], account),
            });
          } else {
            useFinanceStore.setState({
              accounts: upsertById(state.accounts, account),
              archivedAccounts: (state.archivedAccounts || []).filter(
                (x) => x.id !== account.id
              ),
            });
          }
          void persistCurrentStoreState().catch(() => {});
        }
      }
    )
    .on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "budgets",
      },
      (payload) => {
        const state = useFinanceStore.getState();
        const row: any = payload.new || payload.old;

        if (!row?.id || !matchesActiveUser(row)) return;

        if (payload.eventType === "DELETE" || row.is_deleted === true) {
          useFinanceStore.setState({
            budgets: state.budgets.filter((x) => x.id !== row.id),
          });
          void persistCurrentStoreState().catch(() => {});
          logger.info("REALTIME BUDGET DELETE");
          return;
        }

        if (!row.user_id) return;

        const budget = normalizeBudget(row);
        useFinanceStore.setState({
          budgets: upsertById(state.budgets, budget),
        });
        void persistCurrentStoreState().catch(() => {});
        logger.info("REALTIME BUDGET UPSERT");
      }
    )
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "assets" },
      applySimpleTableEvent("assets", normalizeAsset)
    )
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "liabilities" },
      applySimpleTableEvent("liabilities", normalizeLiability)
    )
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "goals" },
      applySimpleTableEvent("goals", normalizeGoal)
    )
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "holdings" },
      applySimpleTableEvent("holdings", normalizeHolding)
    )
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "recurring_rules" },
      applySimpleTableEvent("recurring", normalizeRecurring)
    )
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "investment_transactions" },
      applySimpleTableEvent("investmentTransactions", normalizeInvestmentTransaction)
    )
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "fixed_deposits" },
      applySimpleTableEvent("fixedDeposits", normalizeFixedDeposit)
    )
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "savings_sweeps" },
      applySimpleTableEvent("savingsSweeps", normalizeSavingsSweep)
    )
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "documents" },
      applySimpleTableEvent("documents", normalizeDocument)
    )
    .subscribe((status, _error) => {
      logger.info("REALTIME STATUS");

      if (status === "SUBSCRIBED") {
        setRealtimeStatus("connected");
        onStatus?.("connected");
      } else if (status === "CLOSED") {
        setRealtimeStatus("disconnected");
        onStatus?.("closed");
      } else if (status === "TIMED_OUT") {
        logger.warn("REALTIME TIMED OUT");
        setRealtimeStatus("error");
        onStatus?.("error");
      } else if (status === "CHANNEL_ERROR") {
        logger.warn("REALTIME CHANNEL ERROR — RETRYING");
        setRealtimeStatus("connecting");
      }
    });

  return () => {
    logger.info("REALTIME CLEANUP");

    void supabase!
      .removeChannel(channel)
      .then((_result) => {
        logger.info("REALTIME REMOVE RESULT");
      })
      .catch((_error) => {
        logger.error("REALTIME REMOVE FAILED");
      });
  };
}
