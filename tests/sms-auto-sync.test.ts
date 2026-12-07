import { describe, expect, it } from "@jest/globals";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  chooseAutomaticImportAccount,
  getSmsAutoImportPreferences,
  subscribeToSmsAutoImportPreferences,
  updateSmsAutoImportPreferences,
} from "../lib/smsAutoSync";
import { CapturedFinanceNotification } from "../lib/financeNotificationCapture";
import { Account } from "../lib/types";

const accounts: Account[] = [
  {
    id: "sbi-savings",
    name: "Saving",
    institution: "State Bank of India",
    type: "bank",
    balance: 1000,
    connected: false,
  },
  {
    id: "wallet",
    name: "Saving",
    institution: "Personal",
    type: "wallet",
    balance: 1000,
    connected: false,
  },
];

const notification: CapturedFinanceNotification = {
  id: "notification-1",
  packageName: "android.sms",
  title: "SBIINB",
  text: "Rs 500 debited from your account for a purchase.",
  postedAt: Date.now(),
};

describe("automatic finance message account selection", () => {
  it("routes a uniquely identified bank to its saved account without a fallback", () => {
    const result = chooseAutomaticImportAccount(
      accounts,
      notification,
      { matchedAccountId: undefined, accountTail: undefined, bankName: "State Bank of India" },
      null
    );

    expect(result?.id).toBe("sbi-savings");
  });

  it("prefers the message's known bank over a fallback at another institution", () => {
    const result = chooseAutomaticImportAccount(
      accounts,
      notification,
      { matchedAccountId: undefined, accountTail: undefined, bankName: "State Bank of India" },
      "wallet"
    );

    expect(result?.id).toBe("sbi-savings");
  });

  it("rejects a parsed account that conflicts with the identified bank", () => {
    const result = chooseAutomaticImportAccount(
      accounts,
      notification,
      { matchedAccountId: "wallet", accountTail: undefined, bankName: "State Bank of India" },
      "wallet"
    );

    expect(result?.id).toBe("sbi-savings");
  });

  it("uses the selected fallback only when no bank or account ending identifies the destination", () => {
    const result = chooseAutomaticImportAccount(
      accounts,
      { ...notification, title: "UPI" },
      { matchedAccountId: undefined, accountTail: undefined, bankName: "Bank Alert" },
      "wallet"
    );

    expect(result?.id).toBe("wallet");
  });

  it("keeps unmatched messages for review when more than one account is possible", () => {
    const result = chooseAutomaticImportAccount(
      accounts,
      { ...notification, title: "UPI" },
      { matchedAccountId: undefined, accountTail: undefined, bankName: "Bank Alert" },
      null
    );

    expect(result).toBeNull();
  });

  it("does not guess the only account unless the user set it as a fallback", () => {
    const onlyAccount = [accounts[0]];
    const unmatchedNotification = { ...notification, title: "UPI" };
    const unmatchedAlert = { matchedAccountId: undefined, accountTail: undefined, bankName: "Bank Alert" };

    expect(chooseAutomaticImportAccount(onlyAccount, unmatchedNotification, unmatchedAlert, null)).toBeNull();
    expect(chooseAutomaticImportAccount(onlyAccount, unmatchedNotification, unmatchedAlert, "sbi-savings")?.id).toBe("sbi-savings");
  });

  it("matches Federal Bank, Union Bank, and PhonePe wallet aliases accurately", () => {
    const extendedAccounts: Account[] = [
      ...accounts,
      { id: "fed-1", name: "Federal Salary", institution: "Federal Bank", type: "bank", balance: 15000, connected: false },
      { id: "uni-1", name: "Union Savings", institution: "Union Bank of India", type: "bank", balance: 8000, connected: false },
      { id: "ppe-1", name: "PhonePe Wallet", institution: "PhonePe", type: "wallet", balance: 1200, connected: false },
    ];
    expect(
      chooseAutomaticImportAccount(
        extendedAccounts,
        { ...notification, title: "FEDBNK" },
        { matchedAccountId: undefined, accountTail: undefined, bankName: "Federal Bank" },
        null
      )?.id
    ).toBe("fed-1");
    expect(
      chooseAutomaticImportAccount(
        extendedAccounts,
        { ...notification, title: "UBOI" },
        { matchedAccountId: undefined, accountTail: undefined, bankName: "Union Bank" },
        null
      )?.id
    ).toBe("uni-1");
    expect(
      chooseAutomaticImportAccount(
        extendedAccounts,
        { ...notification, title: "PhonePe" },
        { matchedAccountId: undefined, accountTail: undefined, bankName: "PhonePe" },
        null
      )?.id
    ).toBe("ppe-1");
  });
});

describe("automatic finance message import preference", () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  it("starts with automatic ledger writes turned off", async () => {
    const preferences = await getSmsAutoImportPreferences();
    expect(preferences.enabled).toBe(false);
    expect(preferences.userSetEnabled).toBe(false);
  });

  it("turns off a legacy automatic setting that was never explicitly chosen", async () => {
    await AsyncStorage.setItem("financeos_sms_auto_import_v1", JSON.stringify({ enabled: true, enabledAt: 1000 }));
    const preferences = await getSmsAutoImportPreferences();
    expect(preferences.enabled).toBe(false);
    expect(preferences.userSetEnabled).toBe(false);
  });

  it("saves a user's on/off choice and notifies both app screens", async () => {
    const updates: boolean[] = [];
    const unsubscribe = subscribeToSmsAutoImportPreferences((preferences) => updates.push(preferences.enabled));
    await updateSmsAutoImportPreferences({ enabled: true });
    await updateSmsAutoImportPreferences({ enabled: false });
    unsubscribe();

    expect((await getSmsAutoImportPreferences()).enabled).toBe(false);
    expect(updates).toEqual([true, false]);
  });
});
