import AsyncStorage from "@react-native-async-storage/async-storage";
import { beforeEach, describe, expect, it } from "@jest/globals";
import { validatePasswordStrength } from "../lib/auth";
import { calculateBillSplit } from "../lib/billSplitter";
import { budgetStatus } from "../lib/budget";
import {
  consolidatedNetWorth,
  isExpenseCashflowTransaction,
  isIncomeCashflowTransaction,
  parseLedgerDate,
} from "../lib/finance";
import { createId } from "../lib/id";
import { replayHoldingTransactions } from "../lib/investmentLedger";
import { csvToTransactions, isSafeAttachmentUri, transactionsToCSV } from "../lib/io";
import { clearAppPin, setAppPin, verifyAppPin } from "../lib/pinLock";
import { buildCloudToLocalAccountIdMap, reconcileAccounts, reconcileTransactions } from "../lib/reconcile";
import { compareMonths } from "../lib/reports";
import { resetCachedSecureLedgerKeyForTests } from "../lib/secureLedgerStorage";
import { inspectSmsMessage } from "../lib/smsTracker";
import { useFinanceStore } from "../lib/store";
import { normalizeSyncEntity } from "../lib/syncEngine";
import { parseVoiceCommand } from "../lib/voiceCommands";
import { parseVoiceTranscript } from "../lib/voiceParser";

describe("Comprehensive Audit Regression Coverage", () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    resetCachedSecureLedgerKeyForTests();
    await clearAppPin();
    useFinanceStore.setState({
      accounts: [],
      archivedAccounts: [],
      transactions: [],
      assets: [],
      liabilities: [],
      holdings: [],
      investmentTransactions: [],
      fixedDeposits: [],
      goals: [],
      budgets: [],
      recurring: [],
      alerts: [],
      savingsSweeps: [],
      documents: [],
    });
  });

  describe("Financial calculation accuracy & invariants", () => {
    it("computes consolidated net worth with cards, overdrafts, holdings, and FDs accurately", () => {
      const nw = consolidatedNetWorth({
        accounts: [
          { id: "bank-1", name: "HDFC Bank", institution: "HDFC", type: "bank", balance: 100000, connected: false },
          { id: "cc-1", name: "Regalia", institution: "HDFC", type: "credit_card", balance: -15000, connected: false },
          { id: "overdraft", name: "Flex Bank", institution: "SBI", type: "bank", balance: -2500, connected: false },
        ],
        assets: [{ id: "a1", name: "Gold", type: "gold", purchaseValue: 40000, currentValue: 50000 }],
        liabilities: [{ id: "l1", name: "Auto Loan", originalAmount: 60000, outstandingAmount: 20000 }],
        holdings: [{ quantity: 10, currentPrice: 1500 }],
        fixedDeposits: [{ depositAmount: 25000 }],
      });
      // Assets: 100,000 + 50,000 + 15,000 + 25,000 = 190,000; Liabilities: 15,000 + 2,500 + 20,000 = 37,500
      expect(nw).toBe(152500);
    });

    it("handles budget carry-over, refund net spending, and Subscriptions alias", () => {
      const now = new Date(2026, 6, 15, 12, 0, 0);
      const juneDate = new Date(2026, 5, 10, 12, 0, 0).toISOString();
      const julyDate = new Date(2026, 6, 5, 12, 0, 0).toISOString();

      const status = budgetStatus(
        {
          id: "b-sub",
          category: "Subscriptions",
          monthlyLimit: 2000,
          rollover: true,
          unusedAction: "carry_over",
          createdAt: "2026-06-01T00:00:00.000Z",
        },
        [
          {
            id: "tx-june",
            accountId: "a1",
            amount: 1200,
            type: "expense",
            category: "Subscription",
            date: juneDate,
            source: "manual",
          },
          {
            id: "tx-july-exp",
            accountId: "a1",
            amount: 1500,
            type: "expense",
            category: "Subscriptions",
            date: julyDate,
            source: "manual",
          },
          {
            id: "tx-july-ref",
            accountId: "a1",
            amount: 300,
            type: "refund",
            category: "Subscriptions",
            date: julyDate,
            source: "manual",
          },
        ],
        now,
        []
      );

      // Carry over from June = 2000 - 1200 = 800; effectiveLimit = 2800; spent = 1500 - 300 = 1200
      expect(status.carryOverAmount).toBe(800);
      expect(status.effectiveLimit).toBe(2800);
      expect(status.spent).toBe(1200);
      expect(status.remaining).toBe(1600);
    });

    it("replays chronological investment events accurately across edits and fees", () => {
      const result = replayHoldingTransactions([
        {
          id: "t1",
          holdingId: "h1",
          date: "2026-01-01",
          type: "buy",
          quantity: 10,
          price: 100,
          fees: 20,
        },
        {
          id: "t2",
          holdingId: "h1",
          date: "2026-02-01",
          type: "buy",
          quantity: 10,
          price: 120,
          fees: 20,
        },
        {
          id: "t3",
          holdingId: "h1",
          date: "2026-03-01",
          type: "sell",
          quantity: 5,
          price: 150,
          fees: 10,
        },
      ]);

      // Avg cost after two buys: (1020 + 1220) / 20 = 112
      expect(result.averageCost).toBe(112);
      expect(result.quantity).toBe(15);
      // Realized PnL = 5 * (150 - 112) - 10 = 180
      expect(result.realizedPnl).toBe(180);
    });

    it("assigns sub-paise rounding residual in percent bill split so totals balance", () => {
      const split = calculateBillSplit("Team Lunch", 100, "percent", [
        { id: "p1", name: "A", percentage: 33.33, isPaid: true },
        { id: "p2", name: "B", percentage: 33.33, isPaid: true },
        { id: "p3", name: "C", percentage: 33.34, isPaid: true },
      ]);
      expect(split.assignedTotal).toBe(100);
      expect(split.unallocatedAmount).toBe(0);
      expect(split.remainingAmount).toBe(0);
      expect(split.isBalanced).toBe(true);
      expect(split.isFullySettled).toBe(true);
    });

    it("keeps reversal refunds out of income cashflow while including fees in expenses", () => {
      expect(isIncomeCashflowTransaction({ type: "refund", category: "Shopping" })).toBe(true);
      expect(isIncomeCashflowTransaction({ type: "refund", category: "Reversal" })).toBe(false);
      expect(isIncomeCashflowTransaction({ type: "refund", category: "Other", tags: ["reversal"] })).toBe(false);
      expect(isExpenseCashflowTransaction({ type: "fee" })).toBe(true);
    });

    it("computes compareMonths change safely against negative savings base", () => {
      const res = compareMonths(
        [
          {
            id: "prev-exp",
            accountId: "a1",
            amount: 5000,
            type: "expense",
            category: "Food",
            date: "2026-05-10",
            source: "manual",
          },
          {
            id: "curr-inc",
            accountId: "a1",
            amount: 10000,
            type: "income",
            category: "Salary",
            date: "2026-06-10",
            source: "manual",
          },
        ],
        new Date(2026, 5, 15)
      );
      expect(res.previous.savings).toBe(-5000);
      expect(res.current.savings).toBe(10000);
      expect(res.savingsChange).toBe(300);
    });
  });

  describe("Security, input validation & CSV safety", () => {
    it("escalates PIN lockout duration progressively across consecutive failed cycles", async () => {
      await setAppPin("2580");
      const base = Date.now();
      for (let i = 0; i < 4; i++) {
        await verifyAppPin("0000", base + i * 10);
      }
      const firstLock = await verifyAppPin("0000", base + 50);
      expect(firstLock.lockedRemainingSeconds).toBe(30);

      // Fail again after first lockout expires -> second lockout duration escalates to 120s
      const secondBase = base + 35_000;
      for (let i = 0; i < 4; i++) {
        await verifyAppPin("0000", secondBase + i * 10);
      }
      const secondLock = await verifyAppPin("0000", secondBase + 50);
      expect(secondLock.lockedRemainingSeconds).toBe(120);
    });

    it("enforces password strength rules cleanly", () => {
      expect(validatePasswordStrength("short1")).toMatch(/8 characters/i);
      expect(validatePasswordStrength("12345678")).toMatch(/letter/i);
      expect(validatePasswordStrength("OnlyLetters")).toMatch(/number/i);
      expect(validatePasswordStrength("StrongPass1")).toBeNull();
    });

    it("generates collision-free UUIDs and rejects unsafe URIs or CSV formula injection", () => {
      const a = createId();
      const b = createId();
      expect(a).not.toBe(b);
      expect(a).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);

      expect(isSafeAttachmentUri("javascript:alert(1)")).toBe(false);
      expect(isSafeAttachmentUri("file:///data/receipt.jpg")).toBe(true);
      expect(isSafeAttachmentUri("https://cdn.example.com/r.pdf")).toBe(true);

      const csv = transactionsToCSV([
        {
          id: "csv-1",
          accountId: "a1",
          amount: 250,
          type: "expense",
          category: "Food",
          merchant: "=CMD|'/C calc'!A0",
          note: "Line 1\nLine 2",
          date: "2026-06-15T10:00:00.000Z",
          source: "manual",
        },
      ]);
      expect(csv).toContain("'=CMD");
      const parsed = csvToTransactions(csv);
      expect(parsed).toHaveLength(1);
      expect(parsed[0].note).toContain("Line 2");

      expect(parseLedgerDate("2026-02-31")).toBeNull();
      expect(parseLedgerDate("2026-02-28")).not.toBeNull();
    });
  });

  describe("Store transfer/cascade integrity & sync reconciliation", () => {
    it("reverses legacy transfer balances even without destinationAccountId and unlocks deleted sweep months", () => {
      useFinanceStore.setState({
        accounts: [
          { id: "src-1", name: "Checking", institution: "HDFC", type: "bank", balance: 10000, connected: false },
          { id: "sav-1", name: "Emergency Vault", institution: "SBI", type: "bank", balance: 5000, connected: false },
        ],
        holdings: [
          {
            id: "h-1",
            symbol: "TCS",
            name: "TCS",
            assetClass: "equity",
            quantity: 5,
            averageCost: 3000,
            currentPrice: 3500,
            currency: "INR",
          },
        ],
        investmentTransactions: [
          {
            id: "it-1",
            holdingId: "h-1",
            date: "2026-06-01",
            type: "buy",
            quantity: 5,
            price: 3000,
            fees: 0,
          },
        ],
        savingsSweeps: [
          {
            id: "sweep-2026-05",
            month: "2026-05",
            sweptAt: "2026-06-01T00:00:00.000Z",
            totalSwept: 1000,
            destinationAccountId: "sav-1",
            breakdown: [{ category: "Food", unspentAmount: 1000 }],
          },
        ],
        transactions: [
          {
            id: "tx-sweep-1",
            accountId: "src-1",
            amount: 1000,
            type: "transfer",
            category: "Savings Sweep",
            merchant: "Savings Vault Sweep (2026-05)",
            note: "Internal sweep",
            date: "2026-06-01T00:00:00.000Z",
            source: "manual",
          },
        ],
      });

      // Deleting the sweep transfer restores source balance cleanly and clears the month sweep lock
      useFinanceStore.getState().deleteTransaction("tx-sweep-1");
      expect(useFinanceStore.getState().accounts.find((a) => a.id === "src-1")?.balance).toBe(11000);
      expect(useFinanceStore.getState().savingsSweeps).toHaveLength(0);

      // Deleting a holding removes all linked investment transactions
      useFinanceStore.getState().deleteHolding("h-1");
      expect(useFinanceStore.getState().holdings).toHaveLength(0);
      expect(useFinanceStore.getState().investmentTransactions).toHaveLength(0);
    });

    it("preserves distinct same-minute cloud transactions with different externalIds and remaps cloud account IDs", () => {
      const localAccounts = [
        { id: "local-hdfc", name: "HDFC Checking", institution: "HDFC", type: "bank" as const, balance: 9500, connected: false },
      ];
      const cloudAccounts = [
        { id: "cloud-uuid-hdfc", name: "HDFC Checking", institution: "HDFC", type: "bank" as const, balance: 10000, connected: false },
      ];
      const map = buildCloudToLocalAccountIdMap(localAccounts, cloudAccounts);
      expect(map.get("cloud-uuid-hdfc")).toBe("local-hdfc");

      const rec = reconcileTransactions(
        [],
        [
          {
            id: "c1",
            accountId: "cloud-uuid-hdfc",
            externalId: "ref-1001",
            amount: 100,
            type: "expense",
            category: "Food",
            merchant: "Cafe",
            date: "2026-06-15T10:00:10.000Z",
            source: "sync",
          },
          {
            id: "c2",
            accountId: "cloud-uuid-hdfc",
            externalId: "ref-1002",
            amount: 100,
            type: "expense",
            category: "Food",
            merchant: "Cafe",
            date: "2026-06-15T10:00:45.000Z",
            source: "sync",
          },
        ],
        map
      );
      expect(rec.transactions).toHaveLength(2);
      expect(rec.transactions[0].accountId).toBe("local-hdfc");
      expect(rec.transactions[1].accountId).toBe("local-hdfc");

      const accMerge = reconcileAccounts(localAccounts, cloudAccounts, {
        preserveBalanceIds: new Set(["local-hdfc"]),
      });
      expect(accMerge[0].balance).toBe(9500);
      expect(normalizeSyncEntity("fixeddeposits")).toBe("fixed_deposits");
      expect(normalizeSyncEntity("savingssweeps")).toBe("savings_sweeps");
    });
  });

  describe("SMS & Voice parsing hardening", () => {
    it("blocks collect requests, cancelled/pending SMS, word-fragment false UTRs, and detects flipped card payments", () => {
      const collect = inspectSmsMessage(
        "Collect request of Rs. 999 received from unknown@upi. Approve to pay.",
        "GPAY"
      );
      expect(collect.parsed).toBeNull();

      const cancelled = inspectSmsMessage(
        "Order cancelled for Rs. 450 at Swiggy. Amount will be refunded to your source account.",
        "HDFCBK"
      );
      expect(cancelled.parsed).toBeNull();

      const wordRef = inspectSmsMessage(
        "Rs. 500 debited from A/c **4821 towards reference books on 10-Jun-26. Avl Bal Rs. 4000.",
        "HDFCBK"
      );
      expect(wordRef.parsed).not.toBeNull();
      expect(wordRef.parsed?.referenceNo).toBeUndefined();

      const cardPayment = inspectSmsMessage(
        "Payment of Rs. 8500 received towards Credit Card **9012 debited from A/c **4821.",
        "HDFCBK"
      );
      expect(cardPayment.parsed?.accountTail).toBe("4821");
    });

    it("parses Hinglish multipliers, currency-tagged totals over item quantities, and punctuated commands", () => {
      const coffees = parseVoiceTranscript("Paid 2 coffees for Rs 300 at Blue Tokai");
      expect(coffees.items[0].amount).toBe(300);

      const dedhHazaar = parseVoiceTranscript("Dedh hazaar rent diya");
      expect(dedhHazaar.items[0].amount).toBe(1500);

      const cmd = parseVoiceCommand("Change category to Food.");
      expect(cmd?.type).toBe("edit_last_category");
      expect(cmd?.category).toBe("Food");
    });
  });
});
