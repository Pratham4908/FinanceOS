import { describe, it, expect } from "@jest/globals";
import {
  parseFinancialSMS,
  parseMultipleSMS,
  classifyIndianNarration,
  importParsedSMSAlert,
  importBatchSMSAlerts,
  resolveSmsImportAccount,
  SAMPLE_INDIAN_SMS_PRESETS,
} from "../lib/smsTracker";

describe("SMS Tracking & NLP Ingestion Engine", () => {
  it("resolves an explicit or uniquely matched account and refuses ambiguous imports", () => {
    const accounts = [
      { id: "a1", name: "Savings •4821", institution: "HDFC", type: "bank" as const, balance: 0, connected: false },
      { id: "a2", name: "Salary •1920", institution: "SBI", type: "bank" as const, balance: 0, connected: false },
    ];
    expect(resolveSmsImportAccount(accounts, { accountTail: "1920" }).id).toBe("a2");
    expect(resolveSmsImportAccount(accounts, {}, "a1").id).toBe("a1");
    expect(() => resolveSmsImportAccount(accounts, {})).toThrow("Choose the account");
    expect(() => resolveSmsImportAccount([], {})).toThrow("Add an account");
  });

  it("does not silently route an unmatched message to the only saved account", () => {
    const onlyAccount = [
      { id: "a1", name: "Cash", institution: "Personal", type: "cash" as const, balance: 0, connected: false },
    ];
    expect(() => resolveSmsImportAccount(onlyAccount, {})).toThrow("Choose the account");
    expect(resolveSmsImportAccount(onlyAccount, {}, "a1").id).toBe("a1");
  });

  it("requires an explicit fallback when masked account endings collide", () => {
    const accounts = [
      { id: "a1", name: "Current •4821", institution: "HDFC", type: "bank" as const, balance: 0, connected: false },
      { id: "a2", name: "Card •4821", institution: "HDFC", type: "credit_card" as const, balance: 0, connected: false },
    ];
    expect(resolveSmsImportAccount(accounts, { accountTail: "4821" }, "a2").id).toBe("a2");
    expect(() => resolveSmsImportAccount(accounts, { accountTail: "4821" }, "a3"))
      .toThrow("matches more than one account");
  });

  it("classifies Indian narrations and merchant names correctly", () => {
    const swiggy = classifyIndianNarration("UPI/4291829/DR/swiggy@icici/Order123");
    expect(swiggy.cleanMerchant).toBe("Swiggy");
    expect(swiggy.category).toBe("Food");
    expect(swiggy.paymentMethod).toBe("UPI");

    const amazon = classifyIndianNarration("POS 4019281 AMAZON INDIA RETAIL MUMBAI");
    expect(amazon.cleanMerchant).toBe("Amazon India");
    expect(amazon.category).toBe("Shopping");

    const salary = classifyIndianNarration("NEFT CR-CITI001-ACME TECH SALARY OCT 2026");
    expect(salary.cleanMerchant).toBe("Company Payroll");
    expect(salary.category).toBe("Salary");

    const electricity = classifyIndianNarration("TATA POWER ELECTRICITY BILL");
    expect(electricity.cleanMerchant).toBe("Electricity Bill");
    expect(electricity.category).toBe("Bills");

    const uber = classifyIndianNarration("UBER INDIA RIDES");
    expect(uber.cleanMerchant).toBe("Uber");
    expect(uber.category).toBe("Transport");
  });

  it("parses HDFC bank transactional SMS alert", () => {
    const sms = "Dear Customer, Rs. 650.00 debited from A/C **4821 to SWIGGY on 21-Oct-26 via UPI. Ref 4291802912.";
    const parsed = parseFinancialSMS(sms, "HDFCBK");

    expect(parsed).not.toBeNull();
    expect(parsed?.amount).toBe(650);
    expect(parsed?.type).toBe("expense");
    expect(parsed?.merchant).toBe("Swiggy");
    expect(parsed?.category).toBe("Food");
    expect(parsed?.accountTail).toBe("4821");
    expect(parsed?.paymentMethod).toBe("UPI");
    expect(parsed?.bankName).toBe("HDFC Bank");
  });

  it("parses SBI salary credit SMS alert", () => {
    const sms = "Your A/c **1920 credited by INR 1,45,000.00 on 20-Oct-26 by NEFT/ACME GLOBAL TECH CORP. Available Bal: Rs 2,10,400.00.";
    const parsed = parseFinancialSMS(sms, "SBIINB");

    expect(parsed).not.toBeNull();
    expect(parsed?.amount).toBe(145000);
    expect(parsed?.type).toBe("income");
    expect(parsed?.accountTail).toBe("1920");
    expect(parsed?.bankName).toBe("State Bank of India");
  });

  it("chooses the transaction amount instead of the available balance and keeps notification IDs stable", () => {
    const message = "INR 3,249.00 spent on your HDFC Bank Card ending 9012 at AMAZON INDIA on 19-Oct-26. Available limit: Rs 1,96,751.00.";
    const first = parseFinancialSMS(message, "HDFCBK", { id: "notif-1", postedAt: Date.parse("2026-10-19T10:00:00Z") });
    const second = parseFinancialSMS(message, "HDFCBK", { id: "notif-1", postedAt: Date.parse("2026-10-19T10:00:00Z") });

    expect(first?.amount).toBe(3249);
    expect(first?.type).toBe("expense");
    expect(first?.externalId).toBe(second?.externalId);
    expect(first?.date).toBe("2026-10-19T12:00:00.000Z");
  });

  it("deduplicates the same incoming transaction captured through SMS and a bank notification", async () => {
    const message = "Txn Alert: INR 17.50 spent at TEST CAFE on 23-Oct-26. Ref AUTOIMPORT9941.";
    const smsCapture = parseFinancialSMS(message, "HDFCBK", { id: "sms-capture-9941", postedAt: Date.parse("2026-10-23T10:00:00Z") });
    const notificationCapture = parseFinancialSMS(message, "HDFC Bank", { id: "notification-capture-9941", postedAt: Date.parse("2026-10-23T10:00:01Z") });
    expect(smsCapture).not.toBeNull();
    expect(notificationCapture).not.toBeNull();
    expect(smsCapture?.id).not.toBe(notificationCapture?.id);
    expect(smsCapture?.externalId).toBe(notificationCapture?.externalId);
    if (smsCapture && notificationCapture) {
      await importParsedSMSAlert(smsCapture, "a1");
      const duplicate = await importParsedSMSAlert(notificationCapture, "a1");
      expect(duplicate.isDuplicate).toBe(true);
    }
  });

  it("does not classify a balance-only alert as a transaction", () => {
    expect(parseFinancialSMS("Your available balance is Rs 45,200.00 in account ending 4821.")).toBeNull();
  });

  it("keeps requests, reminders, failed payments, offers, and OTPs out of the ledger", () => {
    const nonTransactions = [
      "UPI payment request: Pay Rs 2,400 to Alex. Approve the request to complete payment.",
      "Reminder: Your card payment of Rs 4,000 is due tomorrow.",
      "Your transaction of Rs 850 failed. Your account has not been debited.",
      "Special offer: Cashback of Rs 200 on your next purchase. Apply now.",
      "Your friend earned Rs 21 after using your referral link. You received Rs 21.",
      "OTP 381204 for payment of Rs 450. Do not share this code.",
      "Your transfer of Rs 1,000 is pending processing.",
    ];

    for (const message of nonTransactions) {
      expect(parseFinancialSMS(message)).toBeNull();
    }
  });

  it("accepts a clearly completed payment confirmation", () => {
    const parsed = parseFinancialSMS("Payment of Rs 725 to CITY CAFE was successful via UPI.", "UPI");
    const paidConfirmation = parseFinancialSMS("You paid Rs 315 to BOOK STORE via UPI.", "UPI");
    expect(parsed).not.toBeNull();
    expect(parsed?.amount).toBe(725);
    expect(parsed?.type).toBe("expense");
    expect(paidConfirmation?.amount).toBe(315);
    expect(paidConfirmation?.type).toBe("expense");
  });

  it("parses multiple SMS messages in batch cleanly", () => {
    const bulk = `Dear Customer, Rs. 650.00 debited from A/C **4821 to SWIGGY on 21-Oct-26 via UPI. Ref 4291802912.
    
Your A/c **1920 credited by INR 1,45,000.00 on 20-Oct-26 by NEFT/ACME GLOBAL TECH CORP. Available Bal: Rs 2,10,400.00.`;
    const list = parseMultipleSMS(bulk);
    expect(list.length).toBe(2);
    expect(list[0].amount).toBe(650);
    expect(list[0].type).toBe("expense");
    expect(list[1].amount).toBe(145000);
    expect(list[1].type).toBe("income");
  });

  it("imports single SMS alert into ledger transactions and detects duplicates", async () => {
    const alert = parseFinancialSMS("Txn Alert: INR 3,249.00 spent on your HDFC Bank Card ending 9012 at AMAZON INDIA on 19-Oct-26. Ref 891238.", "HDFCBK");
    expect(alert).not.toBeNull();
    if (alert) {
      const res1 = await importParsedSMSAlert(alert, "a1");
      expect(res1.success).toBe(true);
      expect(res1.isDuplicate).toBe(false);

      // Attempt duplicate import
      const res2 = await importParsedSMSAlert(alert, "a1");
      expect(res2.isDuplicate).toBe(true);
    }
  });

  it("imports batch SMS alerts and returns accurate counts", async () => {
    const presetAlerts = SAMPLE_INDIAN_SMS_PRESETS.slice(0, 3).map((p) => parseFinancialSMS(p.text, p.sender)!);
    const validAlerts = presetAlerts.filter(Boolean);
    const { importedCount, duplicateCount } = await importBatchSMSAlerts(validAlerts, "a1");
    expect(importedCount + duplicateCount).toBe(validAlerts.length);
  });

  it("parses SBI bare-verb SMS without Rs prefix and compact date", () => {
    const sms =
      "Dear SBI User, your A/c X4821-debited by 500.0 on date 02Dec26 trf to RAMESH KUMAR Refno 633611223344. If not done by u, fwd this SMS to 9223008333 to block card.";
    const parsed = parseFinancialSMS(sms, "SBIINB");

    expect(parsed).not.toBeNull();
    expect(parsed?.amount).toBe(500);
    expect(parsed?.type).toBe("expense");
    expect(parsed?.accountTail).toBe("4821");
    expect(parsed?.bankName).toBe("State Bank of India");
    expect(parsed?.merchant).toBe("RAMESH KUMAR");
    expect(parsed?.referenceNo).toBe("633611223344");
    expect(parsed?.date).toBe("2026-12-02T12:00:00.000Z");
  });

  it("parses ICICI semicolon merchant credit and HDFC Info narration alerts", () => {
    const icici = parseFinancialSMS(
      "ICICI Bank Acct XX4821 debited for Rs 850.00 on 15-Nov-26; SWIGGY credited. UPI:632189012345.",
      "ICICIB"
    );
    expect(icici).not.toBeNull();
    expect(icici?.amount).toBe(850);
    expect(icici?.bankName).toBe("ICICI Bank");
    expect(icici?.merchant).toBe("Swiggy");
    expect(icici?.referenceNo).toBe("632189012345");
    expect(icici?.date).toBe("2026-11-15T12:00:00.000Z");

    const hdfc = parseFinancialSMS(
      "Rs 1,200.00 debited from a/c **4821 on 2026-11-20. Info: UPI-AIRTEL POSTPAID-632500112233.",
      "HDFCBK"
    );
    expect(hdfc).not.toBeNull();
    expect(hdfc?.amount).toBe(1200);
    expect(hdfc?.category).toBe("Bills");
    expect(hdfc?.date).toBe("2026-11-20T12:00:00.000Z");
  });

  it("detects Google Pay and PhonePe notifications accurately", () => {
    const gpay = parseFinancialSMS(
      "Paid Rs 240.00 to Metro Rail using Google Pay on 25-Nov-26. UPI Ref No: 632910203040.",
      "Google Pay"
    );
    expect(gpay).not.toBeNull();
    expect(gpay?.amount).toBe(240);
    expect(gpay?.type).toBe("expense");
    expect(gpay?.bankName).toBe("Google Pay");
    expect(gpay?.paymentMethod).toBe("UPI");
    expect(gpay?.referenceNo).toBe("632910203040");

    const phonepe = parseFinancialSMS(
      "Received Rs 1,500.00 from Rahul Sharma via PhonePe UPI on 26-Nov-26. TXN ID: T261126001122.",
      "PhonePe"
    );
    expect(phonepe).not.toBeNull();
    expect(phonepe?.amount).toBe(1500);
    expect(phonepe?.type).toBe("income");
    expect(phonepe?.bankName).toBe("PhonePe UPI");
    expect(phonepe?.merchant).toBe("Rahul Sharma");
    expect(phonepe?.paymentMethod).toBe("UPI");
  });
});
