import AsyncStorage from "@react-native-async-storage/async-storage";
import { buildAlerts } from "../lib/alerts";
import { downloadAndInstallApk } from "../lib/appUpdater";
import { showAlert, confirmAction } from "../lib/dialog";
import { triggerHaptic } from "../lib/haptics";
import { clearAppPin, setAppPin, verifyAppPin } from "../lib/pinLock";
import { materializeDueRules, nextOccurrence, RecurringRule } from "../lib/recurring";
import { readSecureLedger, sha256Bytes, writeSecureLedger } from "../lib/secureLedgerStorage";
import { useFinanceStore } from "../lib/store";
import { mapPayloadToDatabaseRow, normalizeSyncEntity } from "../lib/syncEngine";
import { parseVoiceTranscript } from "../lib/voiceParser";

describe("Audit Fixes Regression Suite", () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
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

  test("PBKDF2 PIN creation sets version 2 and upgrades legacy v1 hashes on unlock", async () => {
    await clearAppPin();
    await setAppPin("4829");
    const ok = await verifyAppPin("4829");
    expect(ok.valid).toBe(true);

    const { data: storedV2 } = await readSecureLedger<any>("financeos_app_pin_hash_v1");
    expect(storedV2?.version).toBe(2);
    expect(storedV2?.hashHex).toHaveLength(64);

    // Seed legacy SHA-256 v1 PIN record (1025-round hash of `financeos-pin-v1:<salt>:<pin>`)
    const saltHex = "0123456789abcdef0123456789abcdef";
    const utf8 = new TextEncoder().encode(`financeos-pin-v1:${saltHex}:7391`);
    let digest = sha256Bytes(utf8);
    for (let i = 0; i < 1024; i++) {
      digest = sha256Bytes(digest);
    }
    const legacyHash = Array.from(digest)
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");

    await clearAppPin();
    await writeSecureLedger("financeos_app_pin_hash_v1", {
      version: 1,
      saltHex,
      hashHex: legacyHash,
      failedAttempts: 0,
      lockedUntil: 0,
      updatedAt: new Date().toISOString(),
    });

    const upgradedVerify = await verifyAppPin("7391");
    expect(upgradedVerify.valid).toBe(true);

    const { data: afterUpgrade } = await readSecureLedger<any>("financeos_app_pin_hash_v1");
    expect(afterUpgrade?.version).toBe(2);
    expect(afterUpgrade?.hashHex).not.toBe(legacyHash);

    const badVerify = await verifyAppPin("0000");
    expect(badVerify.valid).toBe(false);
  });

  test("recurring rules clamp month-end dates without drift, reject invalid frequency, and bound catch-up", () => {
    const monthlyRule: RecurringRule = {
      id: "r-month",
      name: "Rent",
      accountId: "acc-1",
      amount: 15000,
      type: "expense",
      category: "Rent",
      frequency: "monthly",
      nextRun: "2026-01-31T00:00:00.000Z",
      active: true,
    };

    const feb = nextOccurrence(monthlyRule, new Date(monthlyRule.nextRun));
    expect(feb.slice(0, 10)).toBe("2026-02-28");
    const mar = nextOccurrence(monthlyRule, new Date(feb));
    expect(mar.slice(0, 10)).toBe("2026-03-28");

    const leapRule: RecurringRule = {
      ...monthlyRule,
      frequency: "yearly",
      nextRun: "2024-02-29T00:00:00.000Z",
    };
    expect(nextOccurrence(leapRule, new Date(leapRule.nextRun)).slice(0, 10)).toBe("2025-02-28");

    const badRule = { ...monthlyRule, frequency: "hourly" as any };
    expect(() => nextOccurrence(badRule, new Date(badRule.nextRun))).toThrow(/Unsupported recurring frequency/);

    const ancientWeekly: RecurringRule = {
      ...monthlyRule,
      frequency: "weekly",
      nextRun: "1990-01-01T00:00:00.000Z",
    };
    const { due } = materializeDueRules([ancientWeekly], new Date("2026-12-19T00:00:00.000Z"));
    expect(due.length).toBeLessThanOrEqual(500);
    expect(due.length).toBeGreaterThan(0);
  });

  test("buildAlerts respects AlertPreferences flags cleanly", () => {
    const nowIso = new Date().toISOString();
    const accounts = [{ id: "acc-1", name: "Main", institution: "HDFC", type: "bank" as const, balance: 500, connected: false }];
    const transactions = [
      { id: "tx-s1", accountId: "acc-1", amount: 500, type: "expense" as const, category: "Food", date: nowIso, source: "manual" as const },
      { id: "tx-s2", accountId: "acc-1", amount: 500, type: "expense" as const, category: "Food", date: nowIso, source: "manual" as const },
      { id: "tx-s3", accountId: "acc-1", amount: 500, type: "expense" as const, category: "Food", date: nowIso, source: "manual" as const },
      { id: "tx-s4", accountId: "acc-1", amount: 500, type: "expense" as const, category: "Food", date: nowIso, source: "manual" as const },
      {
        id: "tx-1",
        accountId: "acc-1",
        amount: 50000,
        type: "expense" as const,
        category: "Shopping",
        date: nowIso,
        source: "manual" as const,
      },
    ];
    const budgets = [{ id: "b1", category: "Shopping", monthlyLimit: 5000, rollover: false }];

    const allAlerts = buildAlerts(transactions, budgets, accounts, [], []);
    expect(allAlerts.some((a) => a.id.startsWith("budget_"))).toBe(true);
    expect(allAlerts.some((a) => a.id.startsWith("low_balance_"))).toBe(true);
    expect(allAlerts.some((a) => a.id.startsWith("anomaly_"))).toBe(true);

    const filtered = buildAlerts(transactions, budgets, accounts, [], [], {
      budget: false,
      lowBalance: false,
      largeTx: false,
      topCategory: false,
    });
    expect(filtered.some((a) => a.id.startsWith("budget_"))).toBe(false);
    expect(filtered.some((a) => a.id.startsWith("low_balance_"))).toBe(false);
    expect(filtered.some((a) => a.id.startsWith("anomaly_"))).toBe(false);
  });

  test("appUpdater rejects non-HTTPS APK URLs", async () => {
    const res = await downloadAndInstallApk("http://example.com/update.apk");
    expect(res.success).toBe(false);
    expect(res.error).toMatch(/HTTPS/i);
  });

  test("syncEngine normalizes v2 entities and maps snake_case database rows", () => {
    expect(normalizeSyncEntity("fixed_deposits")).toBe("fixed_deposits");
    expect(normalizeSyncEntity("investment_transaction")).toBe("investment_transactions");
    expect(normalizeSyncEntity("savings_sweeps")).toBe("savings_sweeps");
    expect(normalizeSyncEntity("document")).toBe("documents");

    const row = mapPayloadToDatabaseRow(
      "fixed_deposits",
      "fd-local-1",
      {
        bankName: "SBI",
        depositAmount: 100000,
        interestRate: 7.25,
        tenureMonths: 24,
        autoRenewal: true,
      },
      "user-uuid",
      3
    );
    expect(row.id).toBeUndefined();
    expect(row.bank_name).toBe("SBI");
    expect(row.deposit_amount).toBe(100000);
    expect(row.interest_rate).toBe(7.25);
    expect(row.auto_renewal).toBe(true);
    expect(row.client_version).toBe(3);
  });

  test("store validates liability payments and restores liability outstanding on transaction delete", async () => {
    useFinanceStore.getState().addAccount({
      id: "acc-bank",
      name: "Checking",
      institution: "Your Bank",
      type: "bank",
      balance: 20000,
      connected: false,
    });
    useFinanceStore.getState().addLiability({
      id: "liab-1",
      name: "Home Loan",
      originalAmount: 50000,
      outstandingAmount: 10000,
    });

    const store = useFinanceStore.getState();
    store.payLiability("liab-1", "acc-bank", Number.NaN);
    store.payLiability("liab-1", "acc-bank", -100);
    expect(useFinanceStore.getState().accounts[0].balance).toBe(20000);
    expect(useFinanceStore.getState().liabilities[0].outstandingAmount).toBe(10000);

    store.payLiability("liab-1", "acc-bank", 2500);
    expect(useFinanceStore.getState().accounts[0].balance).toBe(17500);
    expect(useFinanceStore.getState().liabilities[0].outstandingAmount).toBe(7500);

    const paymentTx = useFinanceStore.getState().transactions[0];
    expect(paymentTx.type).toBe("liability_payment");

    useFinanceStore.getState().deleteTransaction(paymentTx.id);
    expect(useFinanceStore.getState().accounts[0].balance).toBe(20000);
    expect(useFinanceStore.getState().liabilities[0].outstandingAmount).toBe(10000);

    await new Promise((resolve) => setTimeout(resolve, 40));
    await useFinanceStore.getState().hydrate();
    expect(useFinanceStore.getState().accounts.some((a) => a.id === "acc-bank")).toBe(true);
  });

  test("voiceParser handles English, Hinglish, and Devanagari phrases cleanly", () => {
    const english = parseVoiceTranscript("Paid 450 at Swiggy for dinner");
    expect(english.items[0].amount).toBe(450);
    expect(english.items[0].merchant).toBe("Swiggy");

    const hinglish = parseVoiceTranscript("Papa se 5000 mila");
    expect(hinglish.items[0].amount).toBe(5000);
    expect(hinglish.items[0].type).toBe("income");

    const devanagari = parseVoiceTranscript("मैंने आज 60 रुपये चाय पर खर्च किए");
    expect(devanagari.items[0].amount).toBe(60);
    expect(devanagari.items[0].type).toBe("expense");
  });

  test("dialog and haptics helpers run safely without throwing", () => {
    expect(() => showAlert("Title", "Message")).not.toThrow();
    expect(() => triggerHaptic("selection")).not.toThrow();
    expect(typeof confirmAction).toBe("function");
  });
});
