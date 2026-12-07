import { beforeEach, describe, expect, it } from "@jest/globals";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { resetCachedSecureLedgerKeyForTests } from "../lib/secureLedgerStorage";
import { useFinanceStore } from "../lib/store";
import * as notificationCapture from "../lib/financeNotificationCapture";
import { processCapturedFinanceMessages, updateSmsAutoImportPreferences } from "../lib/smsAutoSync";
import {
  detectVoiceSmsPairsInLedger,
  getReconciliationAuditLog,
  keepBothReconciliationPair,
  mergeExistingVoiceAndSmsPair,
  saveReconciliationPreferences,
} from "../lib/voiceSmsReconciler";

describe("FinanceOS 2.0 Voice + SMS Reconciliation Engine", () => {
  const baseTime = new Date();

  beforeEach(async () => {
    await AsyncStorage.clear();
    resetCachedSecureLedgerKeyForTests();
    await saveReconciliationPreferences({ windowMinutes: 180, autoMergeHighConfidence: true });
    useFinanceStore.setState({
      accounts: [
        {
          id: "acc-hdfc",
          name: "HDFC Savings **4821",
          institution: "HDFC Bank",
          type: "bank",
          balance: 50000,
          connected: false,
        },
      ],
      transactions: [],
    });
  });

  it("detects high-confidence Voice + SMS duplicate pair and merges without double-counting", async () => {
    useFinanceStore.setState({
      accounts: [
        {
          id: "acc-hdfc",
          name: "HDFC Savings **4821",
          institution: "HDFC Bank",
          type: "bank",
          balance: 48700, // hypothetically deducted twice by 650
          connected: false,
        },
      ],
      transactions: [
        {
          id: "v-1",
          accountId: "acc-hdfc",
          amount: 650,
          type: "expense",
          category: "Food",
          subcategory: "Delivery",
          merchant: "Swiggy",
          paymentMethod: "UPI",
          note: "Dinner biryani",
          date: baseTime.toISOString(),
          source: "voice",
        },
        {
          id: "s-1",
          accountId: "acc-hdfc",
          amount: 650,
          type: "expense",
          category: "Food",
          merchant: "Swiggy",
          paymentMethod: "UPI",
          externalId: "finance-reference:4291802912",
          date: new Date(baseTime.getTime() + 120_000).toISOString(),
          source: "sync",
        },
      ],
    });

    const pairs = detectVoiceSmsPairsInLedger(useFinanceStore.getState().transactions, 180);
    expect(pairs).toHaveLength(1);
    expect(pairs[0].status).toBe("matched");
    expect(pairs[0].score).toBeGreaterThanOrEqual(0.78);

    const merged = await mergeExistingVoiceAndSmsPair("v-1", "s-1");
    expect(merged).toBe(true);

    const state = useFinanceStore.getState();
    expect(state.transactions).toHaveLength(1);
    expect(state.transactions[0].externalId).toBe("finance-reference:4291802912");
    expect(state.transactions[0].note).toContain("Dinner biryani");
    expect(state.accounts[0].balance).toBe(49350); // redundant 650 restored!

    const log = await getReconciliationAuditLog();
    expect(log).toHaveLength(1);
    expect(log[0].action).toBe("merged_existing");
  });

  it("ignores same-amount entries outside the configured time window", () => {
    useFinanceStore.setState({
      transactions: [
        {
          id: "v-morning",
          accountId: "acc-hdfc",
          amount: 50,
          type: "expense",
          category: "Food",
          merchant: "Chai Point",
          date: new Date(baseTime.getTime() - 6 * 3600_000).toISOString(),
          source: "voice",
        },
        {
          id: "s-evening",
          accountId: "acc-hdfc",
          amount: 50,
          type: "expense",
          category: "Food",
          merchant: "Chai Point",
          date: baseTime.toISOString(),
          source: "sync",
        },
      ],
    });

    const pairs = detectVoiceSmsPairsInLedger(useFinanceStore.getState().transactions, 180);
    expect(pairs).toHaveLength(0);
  });

  it("supports keepBoth reconciliation action for genuine back-to-back purchases", async () => {
    useFinanceStore.setState({
      transactions: [
        {
          id: "v-1",
          accountId: "acc-hdfc",
          amount: 100,
          type: "expense",
          category: "Food",
          merchant: "Cafe",
          date: baseTime.toISOString(),
          source: "voice",
        },
        {
          id: "s-1",
          accountId: "acc-hdfc",
          amount: 100,
          type: "expense",
          category: "Shopping",
          merchant: "Bookstore",
          date: new Date(baseTime.getTime() + 180_000).toISOString(),
          source: "sync",
        },
      ],
    });

    const pairs = detectVoiceSmsPairsInLedger(useFinanceStore.getState().transactions, 180);
    expect(pairs).toHaveLength(1);
    await keepBothReconciliationPair(pairs[0]);

    expect(detectVoiceSmsPairsInLedger(useFinanceStore.getState().transactions, 180)).toHaveLength(0);
    expect(useFinanceStore.getState().transactions).toHaveLength(2);
  });

  it("auto-reconciles incoming SMS during sync when a matching Voice transaction already exists", async () => {
    await updateSmsAutoImportPreferences({ enabled: true, defaultAccountId: "acc-hdfc" });
    const voiceTxTime = Date.now();
    useFinanceStore.setState({
      accounts: [
        {
          id: "acc-hdfc",
          name: "HDFC Savings **4821",
          institution: "HDFC Bank",
          type: "bank",
          balance: 49350,
          connected: false,
        },
      ],
      transactions: [
        {
          id: "voice-swiggy",
          accountId: "acc-hdfc",
          amount: 650,
          type: "expense",
          category: "Food",
          merchant: "Swiggy",
          paymentMethod: "UPI",
          note: "Dinner biryani",
          date: new Date(voiceTxTime).toISOString(),
          source: "voice",
        },
      ],
    });

    const getSpy = jest.spyOn(notificationCapture, "getCapturedFinanceNotifications").mockResolvedValue([
      {
        id: "sms-swiggy-cap",
        packageName: "android.sms",
        title: "AD-HDFCBK",
        text: "Rs. 650.00 debited from A/c **4821 to SWIGGY via UPI. Ref 77889911.",
        postedAt: voiceTxTime + 60_000,
      },
    ]);
    const removeSpy = jest.spyOn(notificationCapture, "removeCapturedFinanceNotifications").mockResolvedValue(true);

    const imported = await processCapturedFinanceMessages("auto");
    expect(imported).toBe(0); // Merged onto existing voice entry rather than inserting duplicate!
    expect(removeSpy).toHaveBeenCalledWith(["sms-swiggy-cap"]);

    const state = useFinanceStore.getState();
    expect(state.transactions).toHaveLength(1);
    expect(state.accounts[0].balance).toBe(49350);
    expect(state.transactions[0].externalId).toBe("finance-reference:77889911");

    getSpy.mockRestore();
    removeSpy.mockRestore();
  });
});
