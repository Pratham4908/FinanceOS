import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  clearBalanceDriftAlerts,
  evaluateBalanceDrift,
  getBalanceDriftAlerts,
  resolveBalanceDriftAlert,
} from "../lib/balanceDrift";
import * as notificationCapture from "../lib/financeNotificationCapture";
import { resetCachedSecureLedgerKeyForTests } from "../lib/secureLedgerStorage";
import { processCapturedFinanceMessages, updateSmsAutoImportPreferences } from "../lib/smsAutoSync";
import {
  clearSmsSyncDiagnostics,
  saveSmsSenderRules,
  verifySmsSender,
} from "../lib/smsSenderRules";
import { importParsedSMSAlert, inspectSmsMessage, parseFinancialSMS } from "../lib/smsTracker";
import {
  diffStatementAgainstLedger,
  importMissingStatementRows,
  parseBankStatementCsv,
} from "../lib/statementImporter";
import { useFinanceStore } from "../lib/store";

describe("Zero-License Missed SMS Recovery (Balance Drift, Bank Email Alerts, Statement Diff)", () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    resetCachedSecureLedgerKeyForTests();
    jest.restoreAllMocks();
    await clearBalanceDriftAlerts();
    await clearSmsSyncDiagnostics();
    await saveSmsSenderRules({
      trustedSenders: [],
      blockedSenders: [],
      requireVerifiedSenderForAutoSync: true,
      allowEmailAlertNotifications: false,
    });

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
        {
          id: "acc-cc",
          name: "HDFC Regalia **9012",
          institution: "HDFC Bank",
          type: "credit_card",
          balance: -2000,
          connected: false,
        },
      ],
      transactions: [
        {
          id: "tx-initial-salary",
          accountId: "acc-hdfc",
          amount: 50000,
          type: "income",
          category: "Salary",
          merchant: "ACME",
          date: "2026-12-01T10:00:00.000Z",
          source: "sync",
          externalId: "finance-reference:SAL20261201",
        },
      ],
    });
  });

  it("detects missed SMS spend via bank Avl Bal drift and resolves it to keep balance exact", async () => {
    // User spent Rs 250 earlier without receiving an SMS. Next SMS is Rs 650 at Swiggy with Avl Bal 49,100.
    const alert = parseFinancialSMS(
      "Rs. 650.00 debited from A/c **4821 to SWIGGY on 20-Dec-26 via UPI. Ref 4291802912. Avl Bal: Rs 49,100.00.",
      "AD-HDFCBK"
    );
    expect(alert).not.toBeNull();

    const imported = await importParsedSMSAlert(alert!);
    expect(imported.success).toBe(true);
    expect(imported.driftAlert).toBeTruthy();
    expect(imported.driftAlert?.direction).toBe("missing_expense");
    expect(imported.driftAlert?.expectedBalance).toBe(49350);
    expect(imported.driftAlert?.reportedAvailableBalance).toBe(49100);
    expect(imported.driftAlert?.gapAmount).toBe(250);

    const pendingDrifts = await getBalanceDriftAlerts();
    expect(pendingDrifts).toHaveLength(1);

    const resolved = await resolveBalanceDriftAlert(pendingDrifts[0].id, "record_missing");
    expect(resolved.ok).toBe(true);
    expect(await getBalanceDriftAlerts()).toHaveLength(0);

    const updatedAcc = useFinanceStore.getState().accounts.find((a) => a.id === "acc-hdfc");
    expect(updatedAcc?.balance).toBe(49100);
  });

  it("does not trigger false balance drift alerts on credit cards or uninitialized Rs 0 accounts", () => {
    const ccDrift = evaluateBalanceDrift({
      accountBefore: useFinanceStore.getState().accounts[1],
      savedTransaction: {
        id: "tx-cc",
        accountId: "acc-cc",
        amount: 500,
        type: "expense",
        category: "Shopping",
        date: new Date().toISOString(),
        source: "manual",
      },
      reportedAvailableBalance: 197500,
      hadPriorAccountTransactions: true,
    });
    expect(ccDrift).toBeNull();

    const emptyAccDrift = evaluateBalanceDrift({
      accountBefore: {
        id: "acc-new",
        name: "New SBI **3344",
        institution: "SBI",
        type: "bank",
        balance: 0,
        connected: false,
      },
      savedTransaction: {
        id: "tx-first",
        accountId: "acc-new",
        amount: 100,
        type: "expense",
        category: "Food",
        date: new Date().toISOString(),
        source: "manual",
      },
      reportedAvailableBalance: 24900,
      hadPriorAccountTransactions: false,
    });
    expect(emptyAccDrift).toBeNull();
  });

  it("keeps Gmail bank alerts blocked by default and recovers verified bank email alerts once opted in", async () => {
    const gmailBody =
      "Transaction alert: Rs. 340.00 debited from HDFC Bank A/c **4821 at ZOMATO on 20-Dec-26 via UPI. Ref 7788990011.";

    // Disabled by default
    const disabledCheck = inspectSmsMessage(
      gmailBody,
      "HDFC Bank Alerts",
      { id: "email-1", postedAt: Date.now(), packageName: "com.google.android.gm" },
      { sourceType: "notification" }
    );
    expect(disabledCheck.autoImportEligible).toBe(false);
    expect(disabledCheck.senderVerification.matchedRule).toBe("email_capture_disabled");

    // Opt in
    await saveSmsSenderRules({ allowEmailAlertNotifications: true });
    await updateSmsAutoImportPreferences({ enabled: true });

    const promoCheck = inspectSmsMessage(
      "Special 30% discount offer on HDFC Card using code SAVE30!",
      "HDFC Offers",
      { id: "email-promo", postedAt: Date.now(), packageName: "com.google.android.gm" },
      { sourceType: "notification" }
    );
    expect(promoCheck.accepted).toBe(false);
    expect(promoCheck.messageClass).toBe("promotional");

    const personalCheck = verifySmsSender("Friend Name", {
      packageName: "com.google.android.gm",
      sourceType: "notification",
      bodyHint: "Hey, sending Rs 500 back tomorrow.",
    });
    expect(personalCheck.trusted).toBe(false);

    jest.spyOn(notificationCapture, "getCapturedFinanceNotifications").mockResolvedValue([
      {
        id: "email-2",
        packageName: "com.google.android.gm",
        title: "HDFC Bank Alerts",
        text: gmailBody,
        postedAt: Date.now(),
      },
    ]);
    jest.spyOn(notificationCapture, "removeCapturedFinanceNotifications").mockResolvedValue(true);

    const importedCount = await processCapturedFinanceMessages("auto");
    expect(importedCount).toBe(1);
    const zomato = useFinanceStore
      .getState()
      .transactions.find((t) => t.externalId === "finance-reference:7788990011");
    expect(zomato).toBeTruthy();
    expect(zomato?.amount).toBe(340);
  });

  it("parses Indian bank statement CSV with preamble, keeps captured SMS intact, and imports only missed rows", () => {
    // Existing SMS already recorded ONE Rs 100 UPI expense on 2026-12-18 (without ref) and Salary on 2026-12-01.
    useFinanceStore.setState({
      transactions: [
        {
          id: "tx-sal",
          accountId: "acc-hdfc",
          amount: 50000,
          type: "income",
          category: "Salary",
          merchant: "ACME",
          date: "2026-12-01T10:00:00.000Z",
          source: "sync",
          externalId: "finance-reference:SAL20261201",
        },
        {
          id: "tx-tea-1",
          accountId: "acc-hdfc",
          amount: 100,
          type: "expense",
          category: "Food",
          merchant: "Chai Point",
          date: "2026-12-18T09:15:00.000Z",
          source: "sync",
        },
      ],
    });

    const hdfcCsv = [
      "Account Summary",
      "Account Number:,XXXXXXXX4821",
      "",
      "Date,Narration,Value Dt,Withdrawal Amt.,Deposit Amt.,Chq./Ref.No.,Closing Balance",
      '01/12/2026,"NEFT CR-ACME CORP-SAL20261201",01/12/2026,,50000.00,SAL20261201,50000.00',
      '18/12/2026,"UPI-CHAI POINT-9182736450",18/12/2026,100.00,,9182736450,49900.00',
      '18/12/2026,"UPI-CHAI POINT-9182736451",18/12/2026,100.00,,9182736451,49800.00',
      '19/12/2026,"UPI-METRO RAIL-6655443322",19/12/2026,45.00,,6655443322,49755.00',
    ].join("\n");

    const parsed = parseBankStatementCsv(hdfcCsv);
    expect(parsed).toHaveLength(4);
    expect(parsed[0].type).toBe("income");
    expect(parsed[3].amount).toBe(45);

    const diff = diffStatementAgainstLedger(parsed, useFinanceStore.getState().transactions, "acc-hdfc");
    expect(diff.totalRows).toBe(4);
    expect(diff.matchedExistingCount).toBe(2); // Salary matched by Ref, first Chai Point matched 1-to-1
    expect(diff.missingRows).toHaveLength(2); // Second Chai Point (ref 9182736451) + Metro Rail (45)

    const importRes = importMissingStatementRows(diff, "acc-hdfc");
    expect(importRes.importedCount).toBe(2);

    const acc = useFinanceStore.getState().accounts.find((a) => a.id === "acc-hdfc");
    expect(acc?.balance).toBe(49855); // 50000 - 100 - 45

    // Re-running identical statement diff produces 0 new imports
    const secondDiff = diffStatementAgainstLedger(parsed, useFinanceStore.getState().transactions, "acc-hdfc");
    expect(secondDiff.missingRows).toHaveLength(0);
    const secondImport = importMissingStatementRows(secondDiff, "acc-hdfc");
    expect(secondImport.importedCount).toBe(0);
  });
});
