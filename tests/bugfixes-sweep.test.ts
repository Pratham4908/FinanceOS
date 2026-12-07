import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { buildAlerts } from "../lib/alerts";
import { createDailySnapshot } from "../lib/automation";
import { isSameLocalMonth, toLocalDateKey } from "../lib/finance";
import { resetCachedSecureLedgerKeyForTests } from "../lib/secureLedgerStorage";
import { loadSyncQueue } from "../lib/syncQueue";
import { useFinanceStore } from "../lib/store";
import { executeVoiceCommand } from "../lib/voiceCommands";
import { xirr } from "../lib/xirr";
import * as cloud from "../lib/cloud";

describe("FinanceOS complete-app bugfix sweep", () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    resetCachedSecureLedgerKeyForTests();
    jest.restoreAllMocks();
  });

  describe("XIRR robustness", () => {
    it("returns null for single-sign or same-day or invalid cash flows", () => {
      expect(
        xirr([
          { date: "2025-01-01", amount: -1000 },
          { date: "2026-01-01", amount: -500 },
        ])
      ).toBeNull();

      expect(
        xirr([
          { date: "2025-01-01", amount: 1000 },
          { date: "2026-01-01", amount: 500 },
        ])
      ).toBeNull();

      expect(
        xirr([
          { date: "2025-01-01", amount: -1000 },
          { date: "2025-01-01", amount: 1200 },
        ])
      ).toBeNull();

      expect(
        xirr([
          { date: "not-a-date", amount: -1000 },
          { date: "2026-01-01", amount: 1200 },
        ])
      ).toBeNull();
    });

    it("sorts unsorted cash flows chronologically before computing IRR", () => {
      const forward = xirr([
        { date: "2025-01-01", amount: -1000 },
        { date: "2026-01-01", amount: 1100 },
      ]);
      const reversed = xirr([
        { date: "2026-01-01", amount: 1100 },
        { date: "2025-01-01", amount: -1000 },
      ]);
      expect(forward).not.toBeNull();
      expect(reversed).not.toBeNull();
      expect(reversed as number).toBeCloseTo(forward as number, 6);
    });
  });

  describe("Local calendar date handling & voice queries", () => {
    it("formats date-only strings and Date objects cleanly in local time", () => {
      expect(toLocalDateKey("2026-12-08")).toBe("2026-12-08");
      expect(toLocalDateKey("invalid-date")).toBe("");

      const d = new Date(2026, 11, 8, 0, 15, 0); // Dec 8, 00:15 local time
      expect(toLocalDateKey(d)).toBe("2026-12-08");
      expect(isSameLocalMonth("2026-12-01", d)).toBe(true);
      expect(isSameLocalMonth("2026-11-30", d)).toBe(false);
    });

    it("prevents duplicate daily snapshots on the same local calendar date", () => {
      const now = new Date(2026, 11, 8, 0, 20, 0);
      const localDay = toLocalDateKey(now);
      const first = createDailySnapshot([], [], [], [], now);
      expect(first).not.toBeNull();
      expect(first!.id).toBe(`snap_${localDay}`);

      const second = createDailySnapshot([], [], [], [first!], now);
      expect(second).toBeNull();
    });

    it("sums today's expenses accurately in voice query_today_expenses", () => {
      const todayKey = toLocalDateKey(new Date());
      useFinanceStore.setState({
        accounts: [
          {
            id: "acc-1",
            name: "Main Bank",
            institution: "HDFC",
            type: "bank",
            balance: 10000,
            connected: false,
          },
        ],
        transactions: [
          {
            id: "tx-today-1",
            accountId: "acc-1",
            amount: 145,
            type: "expense",
            category: "Food",
            merchant: "Idli",
            date: todayKey,
            source: "voice",
          },
          {
            id: "tx-old-1",
            accountId: "acc-1",
            amount: 999,
            type: "expense",
            category: "Shopping",
            merchant: "Old Store",
            date: "2020-01-01",
            source: "manual",
          },
        ],
      });

      const res = executeVoiceCommand({
        type: "query_today_expenses",
        rawText: "How much did I spend today?",
      });
      expect(res.executed).toBe(true);
      expect(res.message).toContain("145");
      expect(res.message).toContain("1 expense today");
    });
  });

  describe("Alerts budget category aliases and date safety", () => {
    it("matches case-insensitive & alias budget categories and ignores invalid deadlines", () => {
      const now = new Date();
      const thisMonthKey = toLocalDateKey(new Date(now.getFullYear(), now.getMonth(), 2));

      const alerts = buildAlerts(
        [
          {
            id: "t1",
            accountId: "a1",
            amount: 450,
            type: "expense",
            category: "food",
            merchant: "Tiffin",
            date: thisMonthKey,
            source: "manual",
          },
          {
            id: "t2",
            accountId: "a1",
            amount: 600,
            type: "expense",
            category: "Food & Dining",
            merchant: "Dinner",
            date: thisMonthKey,
            source: "manual",
          },
        ],
        [{ id: "b1", category: "Food", monthlyLimit: 1000, rollover: false }],
        [{ id: "a1", name: "Cash", institution: "Cash", type: "bank", balance: 15000, connected: false }],
        [{ id: "g1", name: "Broken Goal", target: 1000, current: 100, deadline: "not-valid-date" }],
        [
          {
            id: "r1",
            name: "Broken Rule",
            accountId: "a1",
            amount: 500,
            type: "expense",
            category: "Bills",
            frequency: "monthly",
            nextRun: "invalid",
            active: true,
          },
        ]
      );

      expect(alerts.some((a) => a.id === "budget_exceeded_b1")).toBe(true);
      expect(alerts.some((a) => a.id === "goal_deadline_g1")).toBe(false);
      expect(alerts.some((a) => a.id === "recurring_due_r1")).toBe(false);
    });
  });

  describe("Store offline sync enqueueing on cloud errors", () => {
    it("enqueues offline sync operations when budget and holding cloud mutations fail", async () => {
      jest.spyOn(cloud, "saveBudget").mockRejectedValue(new Error("offline"));
      jest.spyOn(cloud, "deleteBudget").mockRejectedValue(new Error("offline"));
      jest.spyOn(cloud, "saveHolding").mockRejectedValue(new Error("offline"));

      useFinanceStore.setState({
        budgets: [],
        holdings: [
          {
            id: "h-1",
            symbol: "NIFTYBEES",
            name: "Nifty 50 ETF",
            assetClass: "etf",
            quantity: 10,
            averageCost: 240,
            currentPrice: 255,
            currency: "INR",
          },
        ],
      });

      useFinanceStore.getState().addBudget({
        id: "b-keep",
        category: "Travel",
        monthlyLimit: 3000,
        rollover: false,
      });
      useFinanceStore.getState().addBudget({
        id: "b-offline",
        category: "Food",
        monthlyLimit: 5000,
        rollover: false,
      });
      useFinanceStore.getState().updateHolding("h-1", { quantity: 12 });
      useFinanceStore.getState().deleteBudget("b-offline");

      // Let dynamic import("./syncQueue") + serialized lock promises flush cleanly
      await new Promise((resolve) => setTimeout(resolve, 150));

      const queue = await loadSyncQueue();
      expect(queue.some((op) => op.entity === "budgets" && op.entityId === "b-keep" && op.action === "upsert")).toBe(true);
      expect(queue.some((op) => op.entity === "holdings" && op.entityId === "h-1" && op.action === "upsert")).toBe(true);
      expect(queue.some((op) => op.entity === "budgets" && op.entityId === "b-offline" && op.action === "delete")).toBe(true);
      expect(queue.some((op) => op.entity === "budgets" && op.entityId === "b-offline" && op.action === "upsert")).toBe(false);
    });
  });
});
