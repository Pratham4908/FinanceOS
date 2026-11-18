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
});
